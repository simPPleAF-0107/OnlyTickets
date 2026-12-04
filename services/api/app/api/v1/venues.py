"""Venue API routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.validators import is_valid_uuid
from app.database import get_async_session
from app.modules.venues.models import Venue, VenueSeat, VenueSection
from app.modules.venues.schemas import VenueResponse, VenueSeatResponse, VenueSectionResponse

router = APIRouter()


async def _resolve_venue(db: AsyncSession, venue_id: str) -> Venue:
    if is_valid_uuid(venue_id):
        cond = or_(Venue.id == venue_id, Venue.slug == venue_id)
    else:
        cond = Venue.slug == venue_id
    result = await db.execute(select(Venue).where(cond))
    venue = result.scalar_one_or_none()
    if not venue:
        raise HTTPException(status_code=404, detail="Venue not found")
    return venue


@router.get("")
async def list_venues(db: AsyncSession = Depends(get_async_session)):
    """List all venues."""
    result = await db.execute(select(Venue).order_by(Venue.name))
    return {
        "success": True,
        "data": [VenueResponse.model_validate(v) for v in result.scalars().all()],
    }


@router.get("/{venue_id}")
async def get_venue(venue_id: str, db: AsyncSession = Depends(get_async_session)):
    """Get venue details by UUID or slug."""
    venue = await _resolve_venue(db, venue_id)
    return {"success": True, "data": VenueResponse.model_validate(venue)}


@router.get("/{venue_id}/sections")
async def get_venue_sections(venue_id: str, db: AsyncSession = Depends(get_async_session)):
    """Get venue seating sections."""
    venue = await _resolve_venue(db, venue_id)
    result = await db.execute(
        select(VenueSection)
        .where(VenueSection.venue_id == venue.id)
        .order_by(VenueSection.display_order)
    )
    return {
        "success": True,
        "data": [VenueSectionResponse.model_validate(s) for s in result.scalars().all()],
    }


@router.get("/{venue_id}/seats")
async def get_venue_seats(venue_id: str, db: AsyncSession = Depends(get_async_session)):
    """Get all seats in a venue with their spatial coordinates."""
    venue = await _resolve_venue(db, venue_id)
    result = await db.execute(
        select(VenueSeat)
        .where(VenueSeat.venue_id == venue.id, VenueSeat.is_active == True)
        .order_by(VenueSeat.section_id, VenueSeat.row_label, VenueSeat.seat_number)
    )
    return {
        "success": True,
        "data": [VenueSeatResponse.model_validate(s) for s in result.scalars().all()],
    }
