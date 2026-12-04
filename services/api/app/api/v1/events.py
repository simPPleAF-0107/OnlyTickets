"""Event API routes."""

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.database import get_async_session
from app.modules.events.models import Event, EventSchedule
from app.modules.events.schemas import EventResponse, EventDetailResponse, EventScheduleResponse

router = APIRouter()


@router.get("")
async def list_events(
    city_id: str | None = None,
    category: str | None = None,
    status_filter: str | None = Query(None, alias="status"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=50),
    db: AsyncSession = Depends(get_async_session),
):
    """List events with optional filters."""
    query = select(Event).where(Event.status == "PUBLISHED")

    if city_id:
        query = query.join(Event.venue).where(
            Event.venue.has(city_id=city_id)
        )
    if category:
        query = query.join(Event.category).where(
            Event.category.has(slug=category)
        )

    query = query.order_by(Event.published_at.desc())
    query = query.offset((page - 1) * page_size).limit(page_size)

    result = await db.execute(query)
    events = result.scalars().all()
    return {
        "success": True,
        "data": [EventResponse.model_validate(e) for e in events],
        "meta": {"page": page, "page_size": page_size},
    }


@router.get("/featured")
async def featured_events(db: AsyncSession = Depends(get_async_session)):
    """Get featured/trending events."""
    result = await db.execute(
        select(Event)
        .where(Event.status == "PUBLISHED")
        .order_by(Event.published_at.desc())
        .limit(6)
    )
    return {
        "success": True,
        "data": [EventResponse.model_validate(e) for e in result.scalars().all()],
    }


@router.get("/upcoming")
async def upcoming_events(db: AsyncSession = Depends(get_async_session)):
    """Get upcoming events (booking not yet open)."""
    result = await db.execute(
        select(Event)
        .where(Event.status == "PUBLISHED")
        .order_by(Event.created_at.desc())
        .limit(12)
    )
    return {
        "success": True,
        "data": [EventResponse.model_validate(e) for e in result.scalars().all()],
    }


@router.get("/{event_id}")
async def get_event(event_id: str, db: AsyncSession = Depends(get_async_session)):
    """Get event details by ID or slug."""
    result = await db.execute(
        select(Event).where((Event.id == event_id) | (Event.slug == event_id))
    )
    event = result.scalar_one_or_none()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    return {
        "success": True,
        "data": EventDetailResponse.model_validate(event),
    }


@router.get("/{event_id}/schedules")
async def get_event_schedules(event_id: str, db: AsyncSession = Depends(get_async_session)):
    """Get schedules for an event."""
    result = await db.execute(
        select(EventSchedule)
        .where(EventSchedule.event_id == event_id)
        .order_by(EventSchedule.starts_at)
    )
    return {
        "success": True,
        "data": [EventScheduleResponse.model_validate(s) for s in result.scalars().all()],
    }
