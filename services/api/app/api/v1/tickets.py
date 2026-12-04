"""Tickets API routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.database import get_async_session
from app.dependencies import get_current_user
from app.modules.auth.models import User
from app.modules.bookings.models import BookingSeat
from app.modules.tickets.models import Ticket
from app.modules.venues.models import VenueSeat

router = APIRouter()


@router.get("/{ticket_code}")
async def get_ticket_by_code(
    ticket_code: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_session),
):
    """Retrieve an issued QR ticket by its code for the owning user."""
    res = await db.execute(
        select(Ticket)
        .options(
            selectinload(Ticket.booking_seat).selectinload(BookingSeat.booking),
            selectinload(Ticket.booking_seat)
            .selectinload(BookingSeat.seat)
            .selectinload(VenueSeat.section),
        )
        .where(Ticket.ticket_code == ticket_code.upper())
    )
    ticket = res.scalar_one_or_none()
    if not ticket or not ticket.booking_seat or ticket.booking_seat.booking.user_id != user.id:
        raise HTTPException(status_code=404, detail="Ticket not found")

    bs = ticket.booking_seat
    section = bs.seat.section.name if bs.seat and bs.seat.section else ""
    row = bs.seat.row_label if bs.seat else ""
    number = bs.seat.seat_number if bs.seat else ""

    return {
        "success": True,
        "data": {
            "id": ticket.id,
            "ticket_code": ticket.ticket_code,
            "qr_data_hash": ticket.qr_data_hash,
            "status": ticket.status,
            "booking_id": bs.booking_id,
            "booking_reference": bs.booking.booking_reference,
            "seat_label": f"{section} · {row}{number}".strip(" ·"),
            "issued_at": ticket.issued_at.isoformat() if ticket.issued_at else None,
        },
    }
