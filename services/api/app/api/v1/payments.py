"""Payment API routes (Razorpay SDK + HMAC verification + sandbox preservation)."""

from __future__ import annotations

from fastapi import APIRouter, Body, Depends, HTTPException, Request
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_async_session
from app.dependencies import get_current_user
from app.modules.auth.models import User
from app.modules.payments.service import PaymentService
from app.realtime.manager import seat_ws_manager

router = APIRouter()


class CreateOrderBody(BaseModel):
    booking_id: str
    payment_method: str = "UPI"


class VerifyPaymentBody(BaseModel):
    booking_id: str | None = None
    order_id: str | None = None
    payment_id: str | None = None
    signature: str = ""
    razorpay_order_id: str | None = None
    razorpay_payment_id: str | None = None
    razorpay_signature: str | None = None
    amount_minor: int | None = None
    currency: str | None = None


@router.post("/create-order")
async def create_payment_order(
    booking_id: str | None = None,
    payment_method: str = "UPI",
    body: CreateOrderBody | None = Body(default=None),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_session),
):
    """Create a Razorpay or sandbox payment order persisted in PostgreSQL."""
    target_booking_id = body.booking_id if body else booking_id
    target_method = body.payment_method if body else payment_method
    if not target_booking_id:
        raise HTTPException(status_code=422, detail="booking_id is required")

    service = PaymentService(db)
    order_data = await service.create_order(
        booking_id=target_booking_id,
        user=user,
        payment_method=target_method,
    )
    return {"success": True, "data": order_data}


@router.post("/verify")
async def verify_payment(
    booking_id: str | None = None,
    order_id: str | None = None,
    payment_id: str | None = None,
    signature: str = "",
    body: VerifyPaymentBody | None = Body(default=None),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_session),
):
    """
    Verify payment server-side (HMAC-SHA256 + gateway & booking checks),
    confirm booking, issue tickets, commit, and broadcast SEAT_SOLD.
    """
    target_booking_id = (body.booking_id if body else None) or booking_id
    target_order_id = (
        (body.razorpay_order_id or body.order_id) if body else order_id
    )
    target_payment_id = (
        (body.razorpay_payment_id or body.payment_id) if body else payment_id
    )
    target_signature = (
        (body.razorpay_signature if body.razorpay_signature is not None else body.signature)
        if body
        else signature
    )

    if not target_payment_id:
        raise HTTPException(status_code=422, detail="payment_id is required")
    if not target_booking_id and not target_order_id:
        raise HTTPException(status_code=422, detail="booking_id or order_id is required")

    service = PaymentService(db)
    result = await service.verify_payment(
        user=user,
        booking_id=target_booking_id,
        order_id=target_order_id,
        payment_id=target_payment_id,
        signature=target_signature,
        amount_minor=body.amount_minor if body else None,
        currency=body.currency if body else None,
    )

    booking = result["booking"]
    await db.commit()
    await seat_ws_manager.broadcast_seat_event(
        schedule_id=booking.event_schedule_id,
        event_type="SEAT_SOLD",
        seat_ids=result["sold_seat_ids"],
    )

    return {
        "success": True,
        "data": {
            "booking_id": booking.id,
            "booking_reference": booking.booking_reference,
            "status": booking.status,
            "order_id": result["order_id"],
            "gateway": result["gateway"],
            "confirmed_at": booking.confirmed_at.isoformat() if booking.confirmed_at else None,
            "tickets": result["tickets"],
        },
    }


@router.post("/webhooks/razorpay")
async def razorpay_webhook(request: Request, db: AsyncSession = Depends(get_async_session)):
    """Receive Razorpay payment webhooks (signature & idempotent handling implemented in Batch 2)."""
    _ = await request.json()
    return {"success": True, "message": "Webhook received"}
