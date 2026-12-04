"""Booking API routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_async_session
from app.dependencies import get_current_user
from app.modules.auth.models import User
from app.modules.bookings.models import Booking
from app.modules.bookings.schemas import HoldRequest
from app.modules.bookings.service import BookingService
from app.modules.venues.models import Venue
from app.realtime.manager import seat_ws_manager

router = APIRouter()


class PromoApplyRequest(BaseModel):
    promo_code: str = Field(min_length=2, max_length=50)


async def _serialize_booking_detail(db: AsyncSession, booking: Booking) -> dict:
    """Serialize booking together with event, venue, seat labels, and issued tickets."""
    event = booking.schedule.event if booking.schedule else None
    venue_name: str | None = None
    if booking.schedule and booking.schedule.venue_id:
        v_res = await db.execute(select(Venue.name).where(Venue.id == booking.schedule.venue_id))
        venue_name = v_res.scalar_one_or_none()

    seats = []
    tickets = []
    for bs in booking.seats or []:
        section_name = bs.seat.section.name if bs.seat and bs.seat.section else "Section"
        row_label = bs.seat.row_label if bs.seat else ""
        seat_number = bs.seat.seat_number if bs.seat else ""
        cat_name = bs.category.name if bs.category else section_name

        seats.append(
            {
                "seat_id": bs.venue_seat_id,
                "section": section_name,
                "row": row_label,
                "number": seat_number,
                "category": cat_name,
                "price_minor": bs.price_minor,
            }
        )
        if bs.ticket:
            tickets.append(
                {
                    "id": bs.ticket.id,
                    "ticket_code": bs.ticket.ticket_code,
                    "qr_data_hash": bs.ticket.qr_data_hash,
                    "status": bs.ticket.status,
                    "seat_label": f"{section_name} · {row_label}{seat_number}",
                    "issued_at": bs.ticket.issued_at.isoformat() if bs.ticket.issued_at else None,
                }
            )

    return {
        "id": booking.id,
        "booking_reference": booking.booking_reference,
        "status": booking.status,
        "seat_count": booking.seat_count,
        "subtotal_minor": booking.subtotal_minor,
        "fees_minor": booking.fees_minor,
        "tax_minor": booking.tax_minor,
        "discount_minor": booking.discount_minor,
        "total_minor": booking.total_minor,
        "currency": booking.currency,
        "promo_code": booking.promo_code,
        "expires_at": booking.expires_at.isoformat(),
        "confirmed_at": booking.confirmed_at.isoformat() if booking.confirmed_at else None,
        "created_at": booking.created_at.isoformat(),
        "event_schedule_id": booking.event_schedule_id,
        "event_title": event.title if event else None,
        "event_slug": event.slug if event else None,
        "cover_image_url": event.cover_image_url if event else None,
        "venue_name": venue_name,
        "schedule_starts_at": booking.schedule.starts_at.isoformat() if booking.schedule else None,
        "seats": seats,
        "tickets": tickets,
    }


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
        await db.commit()
        await seat_ws_manager.broadcast_seat_event(
            schedule_id=booking.event_schedule_id,
            event_type="SEAT_HELD",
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


@router.post("/{booking_id}/promo")
async def apply_promo_code(
    booking_id: str,
    body: PromoApplyRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_session),
):
    """Apply a promo code to an active pending booking."""
    service = BookingService(db)
    try:
        booking = await service.apply_promo(booking_id, user.id, body.promo_code)
        enriched = await service.get_booking(booking.id)
        return {
            "success": True,
            "data": await _serialize_booking_detail(db, enriched or booking),
        }
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/{booking_id}/tickets")
async def list_booking_tickets(
    booking_id: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_session),
):
    """Return issued tickets for a confirmed booking owned by the current user."""
    service = BookingService(db)
    booking = await service.get_booking(booking_id)
    if not booking or booking.user_id != user.id:
        raise HTTPException(status_code=404, detail="Booking not found")
    detail = await _serialize_booking_detail(db, booking)
    return {
        "success": True,
        "data": detail["tickets"],
    }


@router.get("/{booking_id}")
async def get_booking(
    booking_id: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_session),
):
    """Get enriched booking details by UUID or booking reference."""
    service = BookingService(db)
    booking = await service.get_booking(booking_id)
    if not booking or booking.user_id != user.id:
        raise HTTPException(status_code=404, detail="Booking not found")
    return {
        "success": True,
        "data": await _serialize_booking_detail(db, booking),
    }


@router.get("")
async def list_bookings(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_session),
):
    """List current user's bookings with event, seat, and ticket metadata."""
    service = BookingService(db)
    bookings = await service.get_user_bookings(user.id)
    return {
        "success": True,
        "data": [await _serialize_booking_detail(db, b) for b in bookings],
    }
