"""Venue API routes."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_async_session
from app.modules.venues.models import Venue, VenueSection, VenueSeat, SeatViewpoint
from app.modules.venues.schemas import VenueResponse, VenueSectionResponse, VenueSeatResponse, SeatViewpointResponse

router = APIRouter()


@router.get("/{venue_id}")
async def get_venue(venue_id: str, db: AsyncSession = Depends(get_async_session)):
    """Get venue details."""
    result = await db.execute(
        select(Venue).where((Venue.id == venue_id) | (Venue.slug == venue_id))
    )
    venue = result.scalar_one_or_none()
    if not venue:
        raise HTTPException(status_code=404, detail="Venue not found")
    return {"success": True, "data": VenueResponse.model_validate(venue)}


@router.get("/{venue_id}/sections")
async def get_venue_sections(venue_id: str, db: AsyncSession = Depends(get_async_session)):
    """Get venue seating sections."""
    result = await db.execute(
        select(VenueSection)
        .where(VenueSection.venue_id == venue_id)
        .order_by(VenueSection.display_order)
    )
    return {
        "success": True,
        "data": [VenueSectionResponse.model_validate(s) for s in result.scalars().all()],
    }


@router.get("/{venue_id}/seats")
async def get_venue_seats(venue_id: str, db: AsyncSession = Depends(get_async_session)):
    """Get all seats in a venue with their spatial coordinates."""
    result = await db.execute(
        select(VenueSeat)
        .where(VenueSeat.venue_id == venue_id, VenueSeat.is_active == True)
        .order_by(VenueSeat.section_id, VenueSeat.row_label, VenueSeat.seat_number)
    )
    return {
        "success": True,
        "data": [VenueSeatResponse.model_validate(s) for s in result.scalars().all()],
    }
