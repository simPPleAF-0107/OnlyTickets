"""Schedule and seat map API routes."""

from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.validators import is_valid_uuid
from app.database import get_async_session
from app.modules.events.models import Event, EventSchedule
from app.modules.inventory.models import EventSeatInventory, TicketCategory
from app.modules.venues.models import Venue, VenueConfiguration, VenueSeat, VenueSection

router = APIRouter()


async def _resolve_schedule(db: AsyncSession, schedule_id: str) -> EventSchedule | None:
    """Resolve schedule UUID, or map well-known demo aliases to live Cinema / Stadium schedules."""
    if is_valid_uuid(schedule_id):
        res = await db.execute(
            select(EventSchedule)
            .options(selectinload(EventSchedule.event))
            .where(EventSchedule.id == schedule_id)
        )
        return res.scalar_one_or_none()

    now = datetime.now(timezone.utc)
    if schedule_id in ("demo", "sched-1"):
        res = await db.execute(
            select(EventSchedule)
            .options(selectinload(EventSchedule.event))
            .join(EventSchedule.event)
            .join(Venue, EventSchedule.venue_id == Venue.id)
            .where(
                Venue.venue_type == "CINEMA",
                Event.status == "PUBLISHED",
                EventSchedule.status.in_(("SCHEDULED", "LIVE")),
                (EventSchedule.booking_opens_at == None) | (EventSchedule.booking_opens_at <= now),
            )
            .order_by(EventSchedule.starts_at)
            .limit(1)
        )
        return res.scalar_one_or_none()

    if schedule_id in ("stadium-demo", "stadium", "stadium-sports"):
        stmt = (
            select(EventSchedule)
            .options(selectinload(EventSchedule.event))
            .join(EventSchedule.event)
            .join(Venue, EventSchedule.venue_id == Venue.id)
            .outerjoin(VenueConfiguration, EventSchedule.venue_configuration_id == VenueConfiguration.id)
            .where(
                Venue.venue_type == "STADIUM",
                Event.status == "PUBLISHED",
                EventSchedule.status.in_(("SCHEDULED", "LIVE")),
                (EventSchedule.booking_opens_at == None) | (EventSchedule.booking_opens_at <= now),
            )
        )
        if schedule_id == "stadium-sports":
            stmt = stmt.where(VenueConfiguration.config_type == "SPORTS")
        stmt = stmt.order_by(EventSchedule.starts_at).limit(1)
        res = await db.execute(stmt)
        return res.scalar_one_or_none()

    return None


@router.get("/{schedule_id}/seat-map")
async def get_seat_map(schedule_id: str, db: AsyncSession = Depends(get_async_session)):
    """Get complete 3D seat map with live inventory status for a schedule."""
    schedule = await _resolve_schedule(db, schedule_id)
    if not schedule:
        raise HTTPException(status_code=404, detail="Schedule not found")

    venue_res = await db.execute(select(Venue).where(Venue.id == schedule.venue_id))
    venue = venue_res.scalar_one_or_none()

    config = None
    if schedule.venue_configuration_id:
        cfg_res = await db.execute(
            select(VenueConfiguration).where(VenueConfiguration.id == schedule.venue_configuration_id)
        )
        config = cfg_res.scalar_one_or_none()

    inv_result = await db.execute(
        select(EventSeatInventory, VenueSeat, VenueSection, TicketCategory)
        .join(VenueSeat, EventSeatInventory.venue_seat_id == VenueSeat.id)
        .join(VenueSection, VenueSeat.section_id == VenueSection.id)
        .join(TicketCategory, EventSeatInventory.ticket_category_id == TicketCategory.id)
        .where(EventSeatInventory.event_schedule_id == schedule.id)
        .order_by(VenueSection.display_order, VenueSeat.row_label, VenueSeat.seat_number)
    )
    rows = inv_result.all()

    now = datetime.now(timezone.utc)
    sections_map: dict[str, dict] = {}
    seats = []

    for inv, seat, section, category in rows:
        effective_status = inv.status
        if effective_status == "HELD" and inv.hold_expires_at and inv.hold_expires_at < now:
            effective_status = "AVAILABLE"

        if section.id not in sections_map:
            sections_map[section.id] = {
                "id": section.id,
                "name": section.name,
                "section_code": section.section_code,
                "color": category.color_hex,
                "available_count": 0,
                "starting_price_minor": inv.price_minor,
            }
        sec = sections_map[section.id]
        if effective_status == "AVAILABLE":
            sec["available_count"] += 1
        if inv.price_minor < sec["starting_price_minor"]:
            sec["starting_price_minor"] = inv.price_minor

        seats.append(
            {
                "id": seat.id,
                "inventory_id": inv.id,
                "section_id": section.id,
                "section_code": section.section_code,
                "section_name": section.name,
                "row": seat.row_label,
                "number": seat.seat_number,
                "position": {"x": seat.position_x, "y": seat.position_y, "z": seat.position_z},
                "rotation": {"x": seat.rotation_x, "y": seat.rotation_y, "z": seat.rotation_z},
                "eye_height": seat.eye_height,
                "view_target": seat.view_target,
                "status": effective_status,
                "category_id": inv.ticket_category_id,
                "category_color": category.color_hex,
                "category_name": category.name,
                "price_minor": inv.price_minor,
                "is_accessible": seat.is_accessible,
            }
        )

    return {
        "success": True,
        "data": {
            "schedule_id": schedule.id,
            "event_id": schedule.event_id,
            "event_title": schedule.event.title if schedule.event else None,
            "event_slug": schedule.event.slug if schedule.event else None,
            "starts_at": schedule.starts_at.isoformat(),
            "venue_id": schedule.venue_id,
            "venue_name": venue.name if venue else None,
            "venue_type": venue.venue_type if venue else "CINEMA",
            "configuration_id": schedule.venue_configuration_id,
            "stage_configuration": config.stage_configuration if config else None,
            "environment_settings": config.environment_settings if config else None,
            "sections": list(sections_map.values()),
            "seats": seats,
            "total_seats": len(seats),
            "available_seats": sum(1 for s in seats if s["status"] == "AVAILABLE"),
        },
    }
