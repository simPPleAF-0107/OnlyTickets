"""Booking API routes."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_async_session
from app.dependencies import get_current_user
from app.modules.auth.models import User
from app.modules.bookings.schemas import HoldRequest, HoldResponse, BookingResponse
from app.modules.bookings.service import BookingService

router = APIRouter()


@router.post("/hold", status_code=status.HTTP_201_CREATED)
async def hold_seats(
    body: HoldRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_session),
):
    """Temporarily hold seats for checkout."""
    if not user.can_book:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Phone verification required before booking",
        )

    service = BookingService(db)
    try:
        booking = await service.create_hold(
            user_id=user.id,
            schedule_id=body.schedule_id,
            seat_ids=body.seat_ids,
        )
        return {
            "success": True,
            "data": {
                "booking_id": booking.id,
                "booking_reference": booking.booking_reference,
                "status": booking.status,
                "hold_expires_at": booking.expires_at.isoformat(),
                "seat_count": booking.seat_count,
                "subtotal_minor": booking.subtotal_minor,
                "fees_minor": booking.fees_minor,
                "tax_minor": booking.tax_minor,
                "total_minor": booking.total_minor,
                "currency": booking.currency,
            },
        }
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(e))


@router.get("/{booking_id}")
async def get_booking(
    booking_id: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_session),
):
    """Get booking details."""
    service = BookingService(db)
    booking = await service.get_booking(booking_id)
    if not booking or booking.user_id != user.id:
        raise HTTPException(status_code=404, detail="Booking not found")
    return {
        "success": True,
        "data": BookingResponse.model_validate(booking),
    }


@router.get("")
async def list_bookings(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_session),
):
    """List current user's bookings."""
    service = BookingService(db)
    bookings = await service.get_user_bookings(user.id)
    return {
        "success": True,
        "data": [BookingResponse.model_validate(b) for b in bookings],
    }
