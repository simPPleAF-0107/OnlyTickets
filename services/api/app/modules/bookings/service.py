"""Booking service with atomic seat locking, promo discounts, and ticket issuance."""

from __future__ import annotations

import hashlib
import secrets
import string
from datetime import datetime, timedelta, timezone
from uuid import uuid4

from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.config import settings
from app.core.validators import is_valid_uuid
from app.modules.bookings.models import Booking, BookingSeat, BookingStatusHistory
from app.modules.events.models import EventSchedule
from app.modules.inventory.models import EventPricing, EventSeatInventory
from app.modules.tickets.models import Ticket
from app.modules.venues.models import VenueSeat

PROMO_DISCOUNTS_PCT: dict[str, int] = {
    "VENU10": 10,
    "FIRST5": 5,
    "ONLY15": 15,
}


def _generate_booking_ref() -> str:
    """Generate a human-readable booking reference like VENU-A3K9X7."""
    chars = string.ascii_uppercase + string.digits
    suffix = "".join(secrets.choice(chars) for _ in range(6))
    return f"VENU-{suffix}"


def _generate_ticket_code() -> str:
    """Generate a unique ticket code like OT-8F29A1B4."""
    return f"OT-{secrets.token_hex(4).upper()}"


def _compute_qr_hash(ticket_code: str, booking_ref: str, booking_seat_id: str) -> str:
    payload = f"{ticket_code}:{booking_ref}:{booking_seat_id}:{settings.JWT_SECRET_KEY}"
    return hashlib.sha256(payload.encode()).hexdigest()


class BookingService:
    """Handles seat holds, promo calculations, booking confirmation, and ticket issuance."""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def create_hold(
        self, user_id: str, schedule_id: str, seat_ids: list[str]
    ) -> Booking:
        """Atomically hold seats for *user_id* using SELECT ... FOR UPDATE."""
        if not is_valid_uuid(schedule_id):
            raise ValueError("Invalid schedule identifier")
        if len(seat_ids) > settings.MAX_SEATS_PER_BOOKING:
            raise ValueError(f"Maximum {settings.MAX_SEATS_PER_BOOKING} seats per booking")

        unique_ids = sorted(set(seat_ids))
        if not unique_ids or any(not is_valid_uuid(sid) for sid in unique_ids):
            raise ValueError("One or more seat identifiers are invalid")

        now = datetime.now(timezone.utc)

        result = await self.db.execute(
            select(EventSeatInventory)
            .where(
                EventSeatInventory.event_schedule_id == schedule_id,
                EventSeatInventory.venue_seat_id.in_(unique_ids),
            )
            .order_by(EventSeatInventory.venue_seat_id)
            .with_for_update()
        )
        inventory_rows = list(result.scalars().all())

        if len(inventory_rows) != len(unique_ids):
            raise ValueError("One or more seats not found in inventory")

        unavailable = [
            inv
            for inv in inventory_rows
            if inv.status != "AVAILABLE"
            and not (inv.status == "HELD" and inv.hold_expires_at and inv.hold_expires_at < now)
        ]
        if unavailable:
            raise ValueError("One or more selected seats are already held or sold")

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

        subtotal = 0
        total_fees = 0
        total_tax = 0
        for inv in inventory_rows:
            pricing = pricing_cache.get(inv.ticket_category_id)
            fee = pricing.booking_fee_minor if pricing else int(inv.price_minor * 0.035)
            tax_bps = pricing.tax_rate_bps if pricing else 1800
            tax = int((inv.price_minor + fee) * tax_bps / 10000)
            subtotal += inv.price_minor
            total_fees += fee
            total_tax += tax

        total = subtotal + total_fees + total_tax
        expires_at = now + timedelta(seconds=settings.SEAT_HOLD_SECONDS)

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

        for inv in inventory_rows:
            pricing = pricing_cache.get(inv.ticket_category_id)
            fee = pricing.booking_fee_minor if pricing else int(inv.price_minor * 0.035)
            self.db.add(
                BookingSeat(
                    id=str(uuid4()),
                    booking_id=booking.id,
                    venue_seat_id=inv.venue_seat_id,
                    event_seat_inventory_id=inv.id,
                    price_minor=inv.price_minor,
                    fee_minor=fee,
                    ticket_category_id=inv.ticket_category_id,
                )
            )
            inv.status = "HELD"
            inv.hold_expires_at = expires_at
            inv.booking_id = booking.id

        self.db.add(
            BookingStatusHistory(
                id=str(uuid4()),
                booking_id=booking.id,
                old_status=None,
                new_status="PENDING_PAYMENT",
                reason="Seats held for checkout",
                actor_id=user_id,
            )
        )
        await self.db.flush()
        return booking

    async def apply_promo(self, booking_id: str, user_id: str, promo_code: str) -> Booking:
        """Apply a promo code to an active pending booking and recompute totals server-side."""
        booking = await self.get_booking(booking_id)
        if not booking or booking.user_id != user_id:
            raise ValueError("Booking not found")
        if booking.status != "PENDING_PAYMENT":
            raise ValueError("Promo codes can only be applied before payment")

        normalized = promo_code.strip().upper()
        discount_pct = PROMO_DISCOUNTS_PCT.get(normalized)
        if discount_pct is None:
            raise ValueError("Invalid promo code. Try VENU10 or FIRST5.")

        discount_minor = int(booking.subtotal_minor * discount_pct / 100)
        discounted_subtotal = max(0, booking.subtotal_minor - discount_minor)
        fees_minor = int(discounted_subtotal * 0.035)
        tax_minor = int((discounted_subtotal + fees_minor) * 1800 / 10000)
        total_minor = discounted_subtotal + fees_minor + tax_minor

        booking.promo_code = normalized
        booking.discount_minor = discount_minor
        booking.fees_minor = fees_minor
        booking.tax_minor = tax_minor
        booking.total_minor = total_minor
        await self.db.flush()
        return booking

    async def confirm_booking(self, booking_id: str) -> Booking:
        """Confirm a held booking, mark inventory SOLD, and issue persistent QR tickets."""
        if not is_valid_uuid(booking_id):
            res = await self.db.execute(
                select(Booking)
                .where(Booking.booking_reference == booking_id.upper())
                .with_for_update()
            )
        else:
            res = await self.db.execute(
                select(Booking).where(Booking.id == booking_id).with_for_update()
            )
        booking = res.scalar_one_or_none()
        if not booking:
            raise ValueError("Booking not found")
        if booking.status == "CONFIRMED":
            return booking
        if booking.status != "PENDING_PAYMENT":
            raise ValueError(f"Cannot confirm booking in {booking.status} status")

        now = datetime.now(timezone.utc)
        if booking.expires_at and booking.expires_at < now:
            raise ValueError("Booking hold window has expired")

        old_status = booking.status
        booking.status = "CONFIRMED"
        booking.confirmed_at = now

        inv_result = await self.db.execute(
            select(EventSeatInventory)
            .where(EventSeatInventory.booking_id == booking.id)
            .with_for_update()
        )
        for inv in inv_result.scalars().all():
            inv.status = "SOLD"
            inv.hold_expires_at = None

        # Issue one persistent QR Ticket per BookingSeat idempotently
        seats_res = await self.db.execute(
            select(BookingSeat)
            .options(selectinload(BookingSeat.ticket))
            .where(BookingSeat.booking_id == booking.id)
        )
        for bseat in seats_res.scalars().all():
            if not bseat.ticket:
                code = _generate_ticket_code()
                ticket = Ticket(
                    id=str(uuid4()),
                    booking_seat_id=bseat.id,
                    ticket_code=code,
                    qr_data_hash=_compute_qr_hash(
                        code, booking.booking_reference, bseat.id
                    ),
                    status="ACTIVE",
                )
                self.db.add(ticket)
                bseat.ticket = ticket

        self.db.add(
            BookingStatusHistory(
                id=str(uuid4()),
                booking_id=booking.id,
                old_status=old_status,
                new_status="CONFIRMED",
                reason="Payment verified and tickets issued",
                actor_id=booking.user_id,
            )
        )
        await self.db.flush()
        return booking

    def _detail_options(self):
        return (
            selectinload(Booking.schedule).selectinload(EventSchedule.event),
            selectinload(Booking.seats).selectinload(BookingSeat.seat).selectinload(VenueSeat.section),
            selectinload(Booking.seats).selectinload(BookingSeat.category),
            selectinload(Booking.seats).selectinload(BookingSeat.ticket),
        )

    async def get_booking(self, booking_id_or_ref: str) -> Booking | None:
        if is_valid_uuid(booking_id_or_ref):
            cond = or_(
                Booking.id == booking_id_or_ref,
                Booking.booking_reference == booking_id_or_ref.upper(),
            )
        else:
            cond = Booking.booking_reference == booking_id_or_ref.upper()

        result = await self.db.execute(
            select(Booking)
            .options(*self._detail_options())
            .execution_options(populate_existing=True)
            .where(cond)
        )
        return result.scalar_one_or_none()

    async def get_user_bookings(self, user_id: str) -> list[Booking]:
        result = await self.db.execute(
            select(Booking)
            .options(*self._detail_options())
            .where(Booking.user_id == user_id)
            .order_by(Booking.created_at.desc())
        )
        return list(result.scalars().all())
