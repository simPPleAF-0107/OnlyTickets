"""Production-oriented Razorpay and sandbox payment verification service."""

from __future__ import annotations

import asyncio
import hashlib
import hmac
import secrets
from datetime import datetime, timezone
from uuid import uuid4

import razorpay
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import Environment, settings
from app.core.validators import is_valid_uuid
from app.exceptions import (
    BadRequestException,
    ConflictException,
    ForbiddenException,
    NotFoundException,
    PaymentException,
)
from app.modules.auth.models import User
from app.modules.bookings.models import Booking
from app.modules.bookings.service import BookingService
from app.modules.payments.models import Payment


def is_razorpay_configured() -> bool:
    """Return True only when both live/test Razorpay credentials are supplied."""
    return bool(
        settings.RAZORPAY_KEY_ID.strip()
        and settings.RAZORPAY_KEY_SECRET.strip()
    )


def _sandbox_signing_secret() -> str:
    """Derive an isolated server secret for non-production sandbox test signatures."""
    return f"{settings.JWT_SECRET_KEY}:venu-sandbox"


def compute_payment_signature(order_id: str, payment_id: str, secret: str) -> str:
    """Compute Razorpay-compatible HMAC-SHA256 hex digest for `order_id|payment_id`."""
    payload = f"{order_id}|{payment_id}".encode("utf-8")
    return hmac.new(secret.encode("utf-8"), payload, hashlib.sha256).hexdigest()


def verify_payment_signature(
    order_id: str,
    payment_id: str,
    signature: str,
    secret: str,
) -> bool:
    """Constant-time verification of `order_id|payment_id` HMAC-SHA256 signature."""
    if not order_id or not payment_id or not signature or not secret:
        return False
    expected = compute_payment_signature(order_id, payment_id, secret)
    return hmac.compare_digest(expected, signature.strip())


class PaymentService:
    """Handles Razorpay order creation, server-side signature/gateway checks, and sandbox fallback."""

    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    def _build_razorpay_client(self) -> razorpay.Client:
        if not is_razorpay_configured():
            raise PaymentException("Razorpay credentials are not configured")
        return razorpay.Client(
            auth=(settings.RAZORPAY_KEY_ID.strip(), settings.RAZORPAY_KEY_SECRET.strip())
        )

    async def _lock_booking(self, booking_id_or_ref: str) -> Booking | None:
        if is_valid_uuid(booking_id_or_ref):
            cond = or_(
                Booking.id == booking_id_or_ref,
                Booking.booking_reference == booking_id_or_ref.upper(),
            )
        else:
            cond = Booking.booking_reference == booking_id_or_ref.upper()

        res = await self.db.execute(select(Booking).where(cond).with_for_update())
        return res.scalar_one_or_none()

    async def create_order(
        self,
        *,
        booking_id: str,
        user: User,
        payment_method: str = "UPI",
    ) -> dict:
        """Create (or idempotently reuse) a payable order persisted on `payments`."""
        booking = await self._lock_booking(booking_id)
        if not booking:
            raise NotFoundException("Booking", booking_id)
        if booking.user_id != user.id:
            raise ForbiddenException("Booking does not belong to the authenticated user")
        if booking.status == "CONFIRMED":
            raise ConflictException("Booking is already confirmed")
        if booking.status != "PENDING_PAYMENT":
            raise BadRequestException(f"Booking is not payable ({booking.status})")

        now = datetime.now(timezone.utc)
        if booking.expires_at and booking.expires_at < now:
            raise BadRequestException("Booking hold window has expired")
        if booking.total_minor <= 0:
            raise BadRequestException("Booking amount must be greater than zero")

        live_mode = is_razorpay_configured()
        if not live_mode and settings.ENVIRONMENT == Environment.PRODUCTION:
            raise PaymentException("Payment gateway credentials missing in production")

        provider = "razorpay" if live_mode else "razorpay_sandbox"
        normalized_method = payment_method.strip().lower() or "upi"

        existing_res = await self.db.execute(
            select(Payment)
            .where(
                Payment.booking_id == booking.id,
                Payment.status == "CREATED",
            )
            .order_by(Payment.created_at.desc())
            .with_for_update()
        )
        existing_orders = list(existing_res.scalars().all())
        for existing in existing_orders:
            if (
                existing.provider == provider
                and existing.amount_minor == booking.total_minor
                and existing.currency == booking.currency
                and existing.provider_order_id
            ):
                existing.method = normalized_method
                await self.db.flush()
                return {
                    "order_id": existing.provider_order_id,
                    "payment_record_id": existing.id,
                    "booking_id": booking.id,
                    "amount_minor": booking.total_minor,
                    "currency": booking.currency,
                    "payment_method": normalized_method.upper(),
                    "status": existing.status,
                    "gateway": provider,
                    "sandbox_mode": not live_mode,
                    "razorpay_key_id": settings.RAZORPAY_KEY_ID.strip() if live_mode else None,
                }
            # Supersede stale orders (e.g., promo applied or gateway mode changed)
            existing.status = "FAILED"
            existing.gateway_response = {
                **(existing.gateway_response or {}),
                "superseded_reason": "reissued_order",
            }

        if live_mode:
            client = self._build_razorpay_client()
            order_payload = {
                "amount": booking.total_minor,
                "currency": booking.currency,
                "receipt": booking.booking_reference,
                "payment_capture": 1,
                "notes": {
                    "booking_id": booking.id,
                    "schedule_id": booking.event_schedule_id,
                    "user_id": user.id,
                },
            }
            try:
                rzp_order = await asyncio.to_thread(client.order.create, order_payload)
            except Exception as exc:
                raise PaymentException(f"Razorpay order creation failed: {exc}") from exc

            order_id = str(rzp_order.get("id") or "")
            if (
                not order_id
                or int(rzp_order.get("amount", -1)) != booking.total_minor
                or str(rzp_order.get("currency", "")).upper() != booking.currency.upper()
            ):
                raise PaymentException("Razorpay returned mismatched order metadata")
            gateway_response = dict(rzp_order)
        else:
            order_id = f"order_sbx_{secrets.token_hex(10)}"
            gateway_response = {
                "id": order_id,
                "amount": booking.total_minor,
                "currency": booking.currency,
                "receipt": booking.booking_reference,
                "sandbox": True,
            }

        payment = Payment(
            id=str(uuid4()),
            booking_id=booking.id,
            provider=provider,
            provider_order_id=order_id,
            method=normalized_method,
            amount_minor=booking.total_minor,
            currency=booking.currency,
            status="CREATED",
            signature_verified=False,
            idempotency_key=f"ord_{secrets.token_hex(16)}",
            gateway_response=gateway_response,
        )
        self.db.add(payment)
        await self.db.flush()

        return {
            "order_id": order_id,
            "payment_record_id": payment.id,
            "booking_id": booking.id,
            "amount_minor": booking.total_minor,
            "currency": booking.currency,
            "payment_method": normalized_method.upper(),
            "status": payment.status,
            "gateway": provider,
            "sandbox_mode": not live_mode,
            "razorpay_key_id": settings.RAZORPAY_KEY_ID.strip() if live_mode else None,
        }

    async def verify_payment(
        self,
        *,
        user: User,
        payment_id: str,
        booking_id: str | None = None,
        order_id: str | None = None,
        signature: str = "",
        amount_minor: int | None = None,
        currency: str | None = None,
    ) -> dict:
        """
        Verify a payment server-side using HMAC-SHA256 + DB lock + gateway validation,
        then confirm the booking and return committed seat/ticket payloads for broadcast.
        """
        cleaned_payment_id = payment_id.strip()
        if not cleaned_payment_id:
            raise BadRequestException("payment_id is required")

        target_booking: Booking | None = None
        if booking_id:
            target_booking = await self._lock_booking(booking_id)
        elif order_id:
            ord_res = await self.db.execute(
                select(Payment).where(Payment.provider_order_id == order_id).limit(1)
            )
            ord_row = ord_res.scalar_one_or_none()
            if ord_row:
                target_booking = await self._lock_booking(ord_row.booking_id)

        if not target_booking:
            raise NotFoundException("Booking", booking_id or order_id)
        if target_booking.user_id != user.id:
            raise ForbiddenException("Booking does not belong to the authenticated user")

        if target_booking.status == "CONFIRMED":
            raise ConflictException("Payment already verified and booking confirmed")
        if target_booking.status != "PENDING_PAYMENT":
            raise BadRequestException(
                f"Cannot verify payment for booking in {target_booking.status} status"
            )

        now = datetime.now(timezone.utc)
        if target_booking.expires_at and target_booking.expires_at < now:
            raise BadRequestException("Booking hold window has expired")

        # Prevent replaying the same gateway payment_id across bookings
        dup_pay_res = await self.db.execute(
            select(Payment.id)
            .where(
                Payment.provider_payment_id == cleaned_payment_id,
                Payment.status == "CAPTURED",
            )
            .limit(1)
        )
        if dup_pay_res.scalar_one_or_none():
            raise ConflictException("Duplicate payment confirmation rejected")

        pay_stmt = select(Payment).where(Payment.booking_id == target_booking.id)
        if order_id:
            pay_stmt = pay_stmt.where(Payment.provider_order_id == order_id)
        else:
            pay_stmt = pay_stmt.where(Payment.status.in_(("CREATED", "PENDING", "AUTHORIZED")))

        pay_res = await self.db.execute(
            pay_stmt.order_by(Payment.created_at.desc()).limit(1).with_for_update()
        )
        payment = pay_res.scalar_one_or_none()
        if not payment or not payment.provider_order_id:
            raise BadRequestException("No matching payment order found for this booking")
        if payment.status == "CAPTURED":
            raise ConflictException("Payment order is already captured")
        if payment.status in ("FAILED", "REFUNDED", "PARTIALLY_REFUNDED"):
            raise BadRequestException(f"Payment order is not verifiable ({payment.status})")

        if payment.amount_minor != target_booking.total_minor:
            raise BadRequestException("Payment order amount does not match booking total")
        if payment.currency.upper() != target_booking.currency.upper():
            raise BadRequestException("Payment currency mismatch")
        if amount_minor is not None and amount_minor != target_booking.total_minor:
            raise BadRequestException("Submitted payment amount does not match booking total")
        if currency is not None and currency.upper() != target_booking.currency.upper():
            raise BadRequestException("Submitted payment currency does not match booking currency")

        resolved_order_id = payment.provider_order_id

        if payment.provider == "razorpay":
            if not is_razorpay_configured():
                raise PaymentException("Razorpay credentials required to verify live order")

            if not verify_payment_signature(
                resolved_order_id,
                cleaned_payment_id,
                signature,
                settings.RAZORPAY_KEY_SECRET.strip(),
            ):
                raise BadRequestException("Invalid Razorpay payment signature")

            client = self._build_razorpay_client()
            try:
                rzp_payment = await asyncio.to_thread(client.payment.fetch, cleaned_payment_id)
            except Exception as exc:
                raise PaymentException(f"Unable to verify payment with Razorpay: {exc}") from exc

            if str(rzp_payment.get("order_id") or "") != resolved_order_id:
                raise BadRequestException("Gateway payment order_id mismatch")
            if int(rzp_payment.get("amount", -1)) != target_booking.total_minor:
                raise BadRequestException("Gateway payment amount mismatch")
            if str(rzp_payment.get("currency", "")).upper() != target_booking.currency.upper():
                raise BadRequestException("Gateway payment currency mismatch")

            rzp_status = str(rzp_payment.get("status") or "").lower()
            if rzp_status == "authorized":
                try:
                    rzp_payment = await asyncio.to_thread(
                        client.payment.capture,
                        cleaned_payment_id,
                        target_booking.total_minor,
                    )
                    rzp_status = str(rzp_payment.get("status") or "").lower()
                except Exception as exc:
                    raise PaymentException(f"Razorpay payment capture failed: {exc}") from exc

            if rzp_status != "captured":
                raise BadRequestException(f"Gateway payment is not captured ({rzp_status or 'unknown'})")

            payment.gateway_response = {
                **(payment.gateway_response or {}),
                "verified_payment": dict(rzp_payment),
            }
        else:
            # Sandbox verification (strictly prohibited in production environment)
            if settings.ENVIRONMENT == Environment.PRODUCTION:
                raise PaymentException("Sandbox payments are disabled in production")
            if signature.strip() and not verify_payment_signature(
                resolved_order_id,
                cleaned_payment_id,
                signature,
                _sandbox_signing_secret(),
            ):
                raise BadRequestException("Invalid sandbox payment signature")
            payment.gateway_response = {
                **(payment.gateway_response or {}),
                "sandbox_verified_payment_id": cleaned_payment_id,
            }

        payment.provider_payment_id = cleaned_payment_id
        payment.status = "CAPTURED"
        payment.signature_verified = True

        booking_service = BookingService(self.db)
        try:
            confirmed = await booking_service.confirm_booking(target_booking.id)
        except ValueError as exc:
            raise BadRequestException(str(exc)) from exc

        await self.db.flush()
        enriched = await booking_service.get_booking(confirmed.id)

        sold_seat_ids = [
            bs.venue_seat_id
            for bs in ((enriched.seats if enriched else None) or [])
            if bs.venue_seat_id
        ]
        tickets = [
            {
                "ticket_code": bs.ticket.ticket_code,
                "qr_data_hash": bs.ticket.qr_data_hash,
                "status": bs.ticket.status,
            }
            for bs in ((enriched.seats if enriched else None) or [])
            if bs.ticket
        ]

        return {
            "booking": confirmed,
            "sold_seat_ids": sold_seat_ids,
            "tickets": tickets,
            "payment_id": payment.id,
            "order_id": resolved_order_id,
            "gateway": payment.provider,
        }
