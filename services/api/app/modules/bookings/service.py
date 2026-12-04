"""Booking service with seat locking and atomic holds."""

from __future__ import annotations

import secrets
import string
from datetime import datetime, timedelta, timezone
from uuid import uuid4

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.modules.bookings.models import Booking, BookingSeat, BookingStatusHistory
from app.modules.inventory.models import EventSeatInventory, EventPricing, TicketCategory
from app.modules.venues.models import VenueSeat, VenueSection


def _generate_booking_ref() -> str:
    """Generate a human-readable booking reference like VENU-A3K9X7."""
    chars = string.ascii_uppercase + string.digits
    suffix = "".join(secrets.choice(chars) for _ in range(6))
    return f"VENU-{suffix}"


class BookingService:
    """Handles seat holds, booking creation, and state transitions."""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def create_hold(
        self, user_id: str, schedule_id: str, seat_ids: list[str]
    ) -> Booking:
        """
        Atomically hold one or more seats for the given user.

        Uses SELECT ... FOR UPDATE to lock inventory rows and prevent
        double-booking. All seats must be AVAILABLE; if any are not,
        the entire operation fails.
        """
        if len(seat_ids) > settings.MAX_SEATS_PER_BOOKING:
            raise ValueError(f"Maximum {settings.MAX_SEATS_PER_BOOKING} seats per booking")

        # Sort seat IDs for consistent lock ordering
        sorted_ids = sorted(seat_ids)

        # Lock the requested inventory rows
        result = await self.db.execute(
            select(EventSeatInventory)
            .where(
                EventSeatInventory.event_schedule_id == schedule_id,
                EventSeatInventory.venue_seat_id.in_(sorted_ids),
            )
            .order_by(EventSeatInventory.venue_seat_id)
            .with_for_update()
        )
        inventory_rows = list(result.scalars().all())

        # Verify all requested seats were found
        if len(inventory_rows) != len(sorted_ids):
            raise ValueError("One or more seats not found in inventory")

        # Verify all seats are available
        unavailable = [
            inv for inv in inventory_rows
            if inv.status != "AVAILABLE"
            and not (inv.status == "HELD" and inv.hold_expires_at and inv.hold_expires_at < datetime.now(timezone.utc))
        ]
        if unavailable:
            raise ValueError("One or more seats are unavailable")

        # Fetch pricing info for calculations
        subtotal = 0
        total_fees = 0
        total_tax = 0

        # Get pricing for each category
        pricing_cache: dict[str, EventPricing] = {}
        for inv in inventory_rows:
            if inv.ticket_category_id not in pricing_cache:
                pr = await self.db.execute(
                    select(EventPricing).where(
                        EventPricing.event_schedule_id == schedule_id,
                        EventPricing.ticket_category_id == inv.ticket_category_id,
                    )
                )
                pricing = pr.scalar_one_or_none()
                if pricing:
                    pricing_cache[inv.ticket_category_id] = pricing

        for inv in inventory_rows:
            pricing = pricing_cache.get(inv.ticket_category_id)
            fee = pricing.booking_fee_minor if pricing else 0
            tax_bps = pricing.tax_rate_bps if pricing else 1800
            tax = int(inv.price_minor * tax_bps / 10000)
            subtotal += inv.price_minor
            total_fees += fee
            total_tax += tax

        total = subtotal + total_fees + total_tax
        expires_at = datetime.now(timezone.utc) + timedelta(seconds=settings.SEAT_HOLD_SECONDS)

        # Create booking
        booking = Booking(
            id=str(uuid4()),
            user_id=user_id,
            event_schedule_id=schedule_id,
            booking_reference=_generate_booking_ref(),
            status="PENDING_PAYMENT",
            seat_count=len(inventory_rows),
            subtotal_minor=subtotal,
            fees_minor=total_fees,
            tax_minor=total_tax,
            discount_minor=0,
            total_minor=total,
            currency="INR",
            expires_at=expires_at,
        )
        self.db.add(booking)

        # Create booking seats and update inventory
        for inv in inventory_rows:
            pricing = pricing_cache.get(inv.ticket_category_id)
            fee = pricing.booking_fee_minor if pricing else 0

            bs = BookingSeat(
                id=str(uuid4()),
                booking_id=booking.id,
                venue_seat_id=inv.venue_seat_id,
                event_seat_inventory_id=inv.id,
                price_minor=inv.price_minor,
                fee_minor=fee,
                ticket_category_id=inv.ticket_category_id,
            )
            self.db.add(bs)

            # Mark inventory as HELD
            inv.status = "HELD"
            inv.hold_expires_at = expires_at
            inv.booking_id = booking.id

        # Record status history
        history = BookingStatusHistory(
            id=str(uuid4()),
            booking_id=booking.id,
            old_status=None,
            new_status="PENDING_PAYMENT",
            reason="Seats held for payment",
        )
        self.db.add(history)

        await self.db.flush()
        return booking

    async def confirm_booking(self, booking_id: str) -> Booking:
        """Confirm a booking after successful payment."""
        result = await self.db.execute(
            select(Booking).where(Booking.id == booking_id)
        )
        booking = result.scalar_one_or_none()
        if not booking:
            raise ValueError("Booking not found")
        if booking.status != "PENDING_PAYMENT":
            raise ValueError(f"Cannot confirm booking in {booking.status} status")

        old_status = booking.status
        booking.status = "CONFIRMED"
        booking.confirmed_at = datetime.now(timezone.utc)

        # Update inventory to SOLD
        inv_result = await self.db.execute(
            select(EventSeatInventory).where(
                EventSeatInventory.booking_id == booking_id
            )
        )
        for inv in inv_result.scalars().all():
            inv.status = "SOLD"
            inv.hold_expires_at = None

        self.db.add(BookingStatusHistory(
            id=str(uuid4()),
            booking_id=booking.id,
            old_status=old_status,
            new_status="CONFIRMED",
            reason="Payment verified",
        ))

        await self.db.flush()
        return booking

    async def get_user_bookings(self, user_id: str) -> list[Booking]:
        result = await self.db.execute(
            select(Booking)
            .where(Booking.user_id == user_id)
            .order_by(Booking.created_at.desc())
        )
        return list(result.scalars().all())

    async def get_booking(self, booking_id: str) -> Booking | None:
        result = await self.db.execute(
            select(Booking).where(Booking.id == booking_id)
        )
        return result.scalar_one_or_none()
