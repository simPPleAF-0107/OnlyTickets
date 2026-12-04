"""Background worker utilities to expire unpaid seat holds."""

from __future__ import annotations

import logging
from datetime import datetime, timezone
from uuid import uuid4

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.bookings.models import Booking, BookingStatusHistory
from app.modules.inventory.models import EventSeatInventory

logger = logging.getLogger("venu.workers.hold_expiry")


async def release_expired_holds_with_details(
    db: AsyncSession,
) -> list[tuple[str, list[str]]]:
    """Expire overdue PENDING_PAYMENT bookings and return (schedule_id, released_seat_ids)."""
    now = datetime.now(timezone.utc)

    result = await db.execute(
        select(Booking)
        .where(
            Booking.status == "PENDING_PAYMENT",
            Booking.expires_at < now,
        )
        .with_for_update(skip_locked=True)
    )
    expired_bookings = list(result.scalars().all())
    if not expired_bookings:
        return []

    released_events: list[tuple[str, list[str]]] = []
    for booking in expired_bookings:
        booking.status = "EXPIRED"

        inv_result = await db.execute(
            select(EventSeatInventory)
            .where(
                EventSeatInventory.booking_id == booking.id,
                EventSeatInventory.status == "HELD",
            )
            .with_for_update()
        )
        released_seat_ids: list[str] = []
        for inv in inv_result.scalars().all():
            inv.status = "AVAILABLE"
            inv.hold_expires_at = None
            inv.hold_token_hash = None
            inv.booking_id = None
            released_seat_ids.append(inv.venue_seat_id)

        db.add(
            BookingStatusHistory(
                id=str(uuid4()),
                booking_id=booking.id,
                old_status="PENDING_PAYMENT",
                new_status="EXPIRED",
                reason="Seat hold window elapsed before payment confirmation",
            )
        )
        released_events.append((booking.event_schedule_id, released_seat_ids))

    await db.flush()
    logger.info("Expired %d unpaid bookings and released held seats", len(expired_bookings))
    return released_events


async def release_expired_holds(db: AsyncSession) -> int:
    """Expire overdue PENDING_PAYMENT bookings and release locked seat inventory.

    Returns the number of bookings transitioned to EXPIRED.
    """
    released = await release_expired_holds_with_details(db)
    return len(released)
