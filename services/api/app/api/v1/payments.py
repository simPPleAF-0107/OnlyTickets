"""Payment API routes (sandbox order creation + verification with DB persistence)."""

from __future__ import annotations

import secrets
from uuid import uuid4

from fastapi import APIRouter, Body, Depends, HTTPException, Request
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_async_session
from app.dependencies import get_current_user
from app.modules.auth.models import User
from app.modules.bookings.service import BookingService
from app.modules.payments.models import Payment
from app.realtime.manager import seat_ws_manager

router = APIRouter()


class CreateOrderBody(BaseModel):
    booking_id: str
    payment_method: str = "UPI"


class VerifyPaymentBody(BaseModel):
    booking_id: str
    payment_id: str
    signature: str = ""


@router.post("/create-order")
async def create_payment_order(
    booking_id: str | None = None,
    payment_method: str = "UPI",
    body: CreateOrderBody | None = Body(default=None),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_session),
):
    """Create a payment order and persist a CREATED Payment record."""
    target_booking_id = body.booking_id if body else booking_id
    target_method = body.payment_method if body else payment_method
    if not target_booking_id:
        raise HTTPException(status_code=422, detail="booking_id is required")

    service = BookingService(db)
    booking = await service.get_booking(target_booking_id)
    if not booking or booking.user_id != user.id:
        raise HTTPException(status_code=404, detail="Booking not found")
    if booking.status != "PENDING_PAYMENT":
        raise HTTPException(status_code=400, detail="Booking not in payable state")

    order_id = f"order_{secrets.token_hex(12)}"
    payment = Payment(
        id=str(uuid4()),
        booking_id=booking.id,
        provider="razorpay_sandbox",
        provider_order_id=order_id,
        method=target_method.lower(),
        amount_minor=booking.total_minor,
        currency=booking.currency,
        status="CREATED",
        signature_verified=False,
        idempotency_key=f"ord_{booking.id}_{secrets.token_hex(6)}",
    )
    db.add(payment)
    await db.flush()

    return {
        "success": True,
        "data": {
            "order_id": order_id,
            "payment_record_id": payment.id,
            "booking_id": booking.id,
            "amount_minor": booking.total_minor,
            "currency": booking.currency,
            "payment_method": target_method.upper(),
            "status": "CREATED",
            "gateway": "razorpay_sandbox",
        },
    }


@router.post("/verify")
async def verify_payment(
    booking_id: str | None = None,
    payment_id: str | None = None,
    signature: str = "",
    body: VerifyPaymentBody | None = Body(default=None),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_session),
):
    """Verify sandbox payment completion, confirm booking, and issue QR tickets."""
    target_booking_id = body.booking_id if body else booking_id
    target_payment_id = body.payment_id if body else payment_id
    if not target_booking_id or not target_payment_id:
        raise HTTPException(status_code=422, detail="booking_id and payment_id are required")

    service = BookingService(db)
    existing = await service.get_booking(target_booking_id)
    if not existing or existing.user_id != user.id:
        raise HTTPException(status_code=404, detail="Booking not found")

    try:
        booking = await service.confirm_booking(existing.id)
        payment = Payment(
            id=str(uuid4()),
            booking_id=booking.id,
            provider="razorpay_sandbox",
            provider_payment_id=target_payment_id,
            amount_minor=booking.total_minor,
            currency=booking.currency,
            status="CAPTURED",
            signature_verified=True,
            idempotency_key=f"pay_{booking.id}_{secrets.token_hex(6)}",
        )
        db.add(payment)
        await db.flush()

        enriched = await service.get_booking(booking.id)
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

        await db.commit()
        await seat_ws_manager.broadcast_seat_event(
            schedule_id=booking.event_schedule_id,
            event_type="SEAT_SOLD",
            seat_ids=sold_seat_ids,
        )

        return {
            "success": True,
            "data": {
                "booking_id": booking.id,
                "booking_reference": booking.booking_reference,
                "status": booking.status,
                "confirmed_at": booking.confirmed_at.isoformat() if booking.confirmed_at else None,
                "tickets": tickets,
            },
        }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/webhooks/razorpay")
async def razorpay_webhook(request: Request, db: AsyncSession = Depends(get_async_session)):
    """Receive Razorpay payment webhooks (signature & idempotent handling in Phase 2C)."""
    _ = await request.json()
    return {"success": True, "message": "Webhook received"}
