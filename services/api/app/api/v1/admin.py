"""Admin API routes for managing venues, events, schedules, and expired holds."""

from __future__ import annotations

import secrets
from datetime import datetime, timezone
from uuid import uuid4

from fastapi import APIRouter, Depends, Header, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.database import get_async_session
from app.exceptions import ForbiddenException, NotFoundException
from app.modules.events.models import Event, EventSchedule
from app.modules.events.schemas import (
    EventCreateRequest,
    EventResponse,
    EventScheduleResponse,
)
from app.modules.inventory.models import EventPricing, EventSeatInventory, TicketCategory
from app.modules.venues.models import Venue, VenueSeat, VenueSection
from app.modules.venues.schemas import VenueResponse
from app.realtime.manager import seat_ws_manager
from app.workers.hold_expiry import release_expired_holds_with_details

router = APIRouter()


async def require_admin_key(x_admin_key: str | None = Header(default=None)) -> None:
    """Validate X-Admin-Key header in constant time when configured."""
    expected = settings.ADMIN_API_KEY
    if not expected or not x_admin_key or not secrets.compare_digest(x_admin_key, expected):
        raise ForbiddenException("Valid admin API key is required")


class AdminVenueCreateRequest(BaseModel):
    city_id: str
    name: str = Field(min_length=2, max_length=300)
    slug: str = Field(min_length=2, max_length=350)
    address: str | None = None
    venue_type: str = "CINEMA"
    total_capacity: int | None = None
    description: str | None = None


class AdminSectionCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    section_code: str = Field(min_length=1, max_length=20)
    section_type: str = "FLOOR"
    rows: list[str] = Field(default_factory=lambda: ["A", "B"])
    seats_per_row: int = Field(default=10, ge=1, le=50)
    start_z: float = 0.0
    base_y: float = 0.0


class AdminScheduleCreateRequest(BaseModel):
    event_id: str
    venue_id: str
    starts_at: datetime
    ends_at: datetime | None = None
    default_price_minor: int = Field(default=200000, ge=0)


@router.post("/venues", status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_admin_key)])
async def create_venue(
    body: AdminVenueCreateRequest,
    db: AsyncSession = Depends(get_async_session),
):
    """Create a new venue in a city."""
    venue = Venue(
        id=str(uuid4()),
        city_id=body.city_id,
        name=body.name,
        slug=body.slug,
        address=body.address,
        venue_type=body.venue_type,
        total_capacity=body.total_capacity,
        description=body.description,
    )
    db.add(venue)
    await db.flush()
    return {"success": True, "data": VenueResponse.model_validate(venue)}


@router.post(
    "/venues/{venue_id}/sections",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_admin_key)],
)
async def create_venue_section_with_seats(
    venue_id: str,
    body: AdminSectionCreateRequest,
    db: AsyncSession = Depends(get_async_session),
):
    """Create a seating section and generate 3D seat coordinates per row."""
    venue_res = await db.execute(select(Venue).where(Venue.id == venue_id))
    venue = venue_res.scalar_one_or_none()
    if not venue:
        raise NotFoundException("Venue", venue_id)

    section = VenueSection(
        id=str(uuid4()),
        venue_id=venue_id,
        name=body.name,
        section_code=body.section_code.upper(),
        section_type=body.section_type,
        capacity=len(body.rows) * body.seats_per_row,
    )
    db.add(section)
    await db.flush()

    created_seats = 0
    spacing = 0.6
    start_x = -((body.seats_per_row - 1) * spacing) / 2
    for row_idx, row_label in enumerate(body.rows):
        z = body.start_z + row_idx * 1.1
        y = body.base_y + row_idx * 0.2
        for seat_idx in range(body.seats_per_row):
            db.add(
                VenueSeat(
                    id=str(uuid4()),
                    venue_id=venue_id,
                    section_id=section.id,
                    row_label=row_label,
                    seat_number=str(seat_idx + 1),
                    position_x=round(start_x + seat_idx * spacing, 4),
                    position_y=round(y, 4),
                    position_z=round(z, 4),
                    eye_height=1.2,
                    view_target={"x": 0, "y": 2.5, "z": -9},
                )
            )
            created_seats += 1

    await db.flush()
    return {
        "success": True,
        "data": {"section_id": section.id, "created_seats": created_seats},
    }


@router.post("/events", status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_admin_key)])
async def create_event(
    body: EventCreateRequest,
    db: AsyncSession = Depends(get_async_session),
):
    """Create and publish a new event."""
    slug_base = body.title.lower().strip().replace(" ", "-")
    slug = f"{slug_base}-{secrets.token_hex(3)}"
    event = Event(
        id=str(uuid4()),
        category_id=body.category_id,
        venue_id=body.venue_id,
        title=body.title,
        slug=slug,
        description=body.description,
        short_description=body.short_description,
        cover_image_url=body.cover_image_url,
        age_limit=body.age_limit,
        language=body.language,
        duration_minutes=body.duration_minutes,
        tags=body.tags or [],
        status="PUBLISHED",
        published_at=datetime.now(timezone.utc),
    )
    db.add(event)
    await db.flush()
    return {"success": True, "data": EventResponse.model_validate(event)}


@router.post("/schedules", status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_admin_key)])
async def create_schedule(
    body: AdminScheduleCreateRequest,
    db: AsyncSession = Depends(get_async_session),
):
    """Create a schedule and initialize AVAILABLE inventory for every seat in the venue."""
    schedule = EventSchedule(
        id=str(uuid4()),
        event_id=body.event_id,
        venue_id=body.venue_id,
        starts_at=body.starts_at,
        ends_at=body.ends_at,
        status="SCHEDULED",
    )
    db.add(schedule)
    await db.flush()

    cat_res = await db.execute(select(TicketCategory).order_by(TicketCategory.display_order).limit(1))
    default_cat = cat_res.scalar_one_or_none()

    seats_res = await db.execute(
        select(VenueSeat).where(VenueSeat.venue_id == body.venue_id, VenueSeat.is_active == True)
    )
    venue_seats = list(seats_res.scalars().all())

    inventory_count = 0
    if default_cat and venue_seats:
        db.add(
            EventPricing(
                id=str(uuid4()),
                event_schedule_id=schedule.id,
                ticket_category_id=default_cat.id,
                price_minor=body.default_price_minor,
            )
        )
        for seat in venue_seats:
            db.add(
                EventSeatInventory(
                    id=str(uuid4()),
                    event_schedule_id=schedule.id,
                    venue_seat_id=seat.id,
                    ticket_category_id=default_cat.id,
                    status="AVAILABLE",
                    price_minor=body.default_price_minor,
                )
            )
            inventory_count += 1

    await db.flush()
    return {
        "success": True,
        "data": {
            "schedule": EventScheduleResponse.model_validate(schedule),
            "initialized_seats": inventory_count,
        },
    }


@router.post("/holds/expire", dependencies=[Depends(require_admin_key)])
async def trigger_hold_expiry(db: AsyncSession = Depends(get_async_session)):
    """Expire overdue seat holds and release inventory back to AVAILABLE."""
    released = await release_expired_holds_with_details(db)
    await db.commit()
    for schedule_id, seat_ids in released:
        if seat_ids:
            await seat_ws_manager.broadcast_seat_event(
                schedule_id=schedule_id,
                event_type="SEAT_RELEASED",
                seat_ids=seat_ids,
            )
    return {"success": True, "data": {"expired_bookings": len(released)}}
