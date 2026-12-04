"""Favorites API routes backed by PostgreSQL favorites table."""

from __future__ import annotations

from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.validators import is_valid_uuid
from app.database import get_async_session
from app.dependencies import get_current_user
from app.modules.auth.models import User
from app.modules.bookings.models import Favorite
from app.modules.events.models import Event

router = APIRouter()


async def _resolve_event(db: AsyncSession, event_id_or_slug: str) -> Event:
    if is_valid_uuid(event_id_or_slug):
        cond = or_(Event.id == event_id_or_slug, Event.slug == event_id_or_slug)
    else:
        cond = Event.slug == event_id_or_slug
    res = await db.execute(select(Event).where(cond))
    event = res.scalar_one_or_none()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    return event


@router.get("")
async def list_favorites(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_session),
):
    """List saved events for the current authenticated user."""
    res = await db.execute(
        select(Favorite, Event)
        .join(Event, Favorite.event_id == Event.id)
        .where(Favorite.user_id == user.id)
        .order_by(Favorite.created_at.desc())
    )
    items = [
        {
            "favorite_id": fav.id,
            "event_id": ev.id,
            "slug": ev.slug,
            "title": ev.title,
            "cover_image_url": ev.cover_image_url,
            "min_price_minor": ev.min_price_minor,
            "saved_at": fav.created_at.isoformat(),
        }
        for fav, ev in res.all()
    ]
    return {"success": True, "data": items}


@router.post("/{event_id_or_slug}")
async def add_favorite(
    event_id_or_slug: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_session),
):
    """Bookmark an event idempotently for the current user."""
    event = await _resolve_event(db, event_id_or_slug)
    existing_res = await db.execute(
        select(Favorite).where(
            Favorite.user_id == user.id,
            Favorite.event_id == event.id,
        )
    )
    existing = existing_res.scalar_one_or_none()
    if not existing:
        existing = Favorite(id=str(uuid4()), user_id=user.id, event_id=event.id)
        db.add(existing)
        await db.flush()

    return {
        "success": True,
        "data": {"event_id": event.id, "slug": event.slug, "saved": True},
    }


@router.delete("/{event_id_or_slug}")
async def remove_favorite(
    event_id_or_slug: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_session),
):
    """Remove an event bookmark for the current user."""
    event = await _resolve_event(db, event_id_or_slug)
    res = await db.execute(
        select(Favorite).where(
            Favorite.user_id == user.id,
            Favorite.event_id == event.id,
        )
    )
    fav = res.scalar_one_or_none()
    if fav:
        await db.delete(fav)
        await db.flush()

    return {
        "success": True,
        "data": {"event_id": event.id, "slug": event.slug, "saved": False},
    }
