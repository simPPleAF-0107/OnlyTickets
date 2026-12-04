"""Event discovery and schedule API routes."""

from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.validators import is_valid_uuid
from app.database import get_async_session
from app.modules.events.models import Category, Event, EventSchedule
from app.modules.events.schemas import (
    EventDetailResponse,
    EventResponse,
    EventScheduleResponse,
)
from app.modules.locations.models import City
from app.modules.venues.models import Venue

router = APIRouter()


def _serialize_event(event: Event, detail: bool = False) -> dict:
    """Serialize Event ORM with joined category, venue, city, and next schedule summary."""
    now = datetime.now(timezone.utc)
    active_schedules = sorted(
        [s for s in (event.schedules or []) if s.status in ("SCHEDULED", "LIVE")],
        key=lambda s: s.starts_at,
    )
    next_sched = active_schedules[0] if active_schedules else None
    is_upcoming = bool(
        next_sched and next_sched.booking_opens_at and next_sched.booking_opens_at > now
    )

    schema_cls = EventDetailResponse if detail else EventResponse
    payload = schema_cls.model_validate(event).model_dump()
    payload["category_name"] = event.category.name if event.category else None
    payload["category_slug"] = event.category.slug if event.category else None
    payload["venue_name"] = event.venue.name if event.venue else None
    payload["venue_slug"] = event.venue.slug if event.venue else None
    payload["city_name"] = (
        event.venue.city.name if event.venue and event.venue.city else None
    )
    payload["next_schedule_id"] = next_sched.id if next_sched else None
    payload["next_starts_at"] = next_sched.starts_at if next_sched else None
    payload["booking_opens_at"] = next_sched.booking_opens_at if next_sched else None
    payload["is_upcoming"] = is_upcoming
    return payload


def _event_options():
    return (
        selectinload(Event.category),
        selectinload(Event.venue).selectinload(Venue.city),
        selectinload(Event.schedules),
    )


@router.get("")
async def list_events(
    city_id: str | None = None,
    category: str | None = None,
    q: str | None = None,
    language: str | None = None,
    upcoming: bool | None = None,
    sort: str = Query("date", pattern="^(date|price|name)$"),
    status_filter: str | None = Query(None, alias="status"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=50),
    db: AsyncSession = Depends(get_async_session),
):
    """List published events with city, category, language, search, and sort filters."""
    target_status = status_filter or "PUBLISHED"
    query = select(Event).options(*_event_options()).where(Event.status == target_status)

    if city_id:
        if is_valid_uuid(city_id):
            query = query.join(Event.venue).where(Venue.city_id == city_id)
        else:
            query = query.join(Event.venue).join(Venue.city).where(
                or_(City.slug == city_id.lower(), func.lower(City.name) == city_id.lower())
            )

    if category and category.lower() != "all":
        query = query.join(Event.category).where(Category.slug == category.lower())

    if language and language.lower() != "all":
        query = query.where(Event.language.ilike(f"%{language.strip()}%"))

    if q and q.strip():
        pattern = f"%{q.strip()}%"
        query = query.outerjoin(Event.venue).where(
            or_(
                Event.title.ilike(pattern),
                Event.short_description.ilike(pattern),
                Event.description.ilike(pattern),
                Venue.name.ilike(pattern),
            )
        )

    result = await db.execute(query)
    events = list(result.scalars().unique().all())
    serialized = [_serialize_event(ev) for ev in events]

    if upcoming is not None:
        serialized = [e for e in serialized if e["is_upcoming"] is upcoming]

    if sort == "price":
        serialized.sort(key=lambda e: e.get("min_price_minor") or 0)
    elif sort == "name":
        serialized.sort(key=lambda e: (e.get("title") or "").lower())
    else:
        serialized.sort(
            key=lambda e: (
                e["next_starts_at"] is None,
                e["next_starts_at"] or e["created_at"],
            )
        )

    total = len(serialized)
    start = (page - 1) * page_size
    paged = serialized[start : start + page_size]
    return {
        "success": True,
        "data": paged,
        "meta": {"page": page, "page_size": page_size, "total": total},
    }


@router.get("/featured")
async def featured_events(
    city_id: str | None = None,
    db: AsyncSession = Depends(get_async_session),
):
    """Get featured live-booking events."""
    query = select(Event).options(*_event_options()).where(Event.status == "PUBLISHED")
    if city_id:
        if is_valid_uuid(city_id):
            query = query.join(Event.venue).where(Venue.city_id == city_id)
        else:
            query = query.join(Event.venue).join(Venue.city).where(City.slug == city_id.lower())

    result = await db.execute(query.order_by(Event.published_at.desc()))
    serialized = [_serialize_event(e) for e in result.scalars().unique().all()]
    live_events = [e for e in serialized if not e["is_upcoming"]]
    return {
        "success": True,
        "data": (live_events or serialized)[:6],
    }


@router.get("/upcoming")
async def upcoming_events(
    city_id: str | None = None,
    db: AsyncSession = Depends(get_async_session),
):
    """Get upcoming events whose booking window opens in the future."""
    query = select(Event).options(*_event_options()).where(Event.status == "PUBLISHED")
    if city_id:
        if is_valid_uuid(city_id):
            query = query.join(Event.venue).where(Venue.city_id == city_id)
        else:
            query = query.join(Event.venue).join(Venue.city).where(City.slug == city_id.lower())

    result = await db.execute(query.order_by(Event.created_at.desc()))
    serialized = [_serialize_event(e) for e in result.scalars().unique().all()]
    upcoming_list = [e for e in serialized if e["is_upcoming"]]
    return {
        "success": True,
        "data": (upcoming_list or serialized)[:12],
    }


async def _find_event(db: AsyncSession, event_id: str) -> Event | None:
    if is_valid_uuid(event_id):
        condition = or_(Event.id == event_id, Event.slug == event_id)
    else:
        condition = Event.slug == event_id
    result = await db.execute(select(Event).options(*_event_options()).where(condition))
    return result.scalar_one_or_none()


@router.get("/{event_id}")
async def get_event(event_id: str, db: AsyncSession = Depends(get_async_session)):
    """Get event details by UUID or slug."""
    event = await _find_event(db, event_id)
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    return {
        "success": True,
        "data": _serialize_event(event, detail=True),
    }


@router.get("/{event_id}/schedules")
async def get_event_schedules(event_id: str, db: AsyncSession = Depends(get_async_session)):
    """Get schedules for an event identified by UUID or slug."""
    event = await _find_event(db, event_id)
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    result = await db.execute(
        select(EventSchedule)
        .where(EventSchedule.event_id == event.id)
        .order_by(EventSchedule.starts_at)
    )
    return {
        "success": True,
        "data": [EventScheduleResponse.model_validate(s) for s in result.scalars().all()],
    }
