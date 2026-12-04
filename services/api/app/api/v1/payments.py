"""Payment API routes."""

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_async_session
from app.dependencies import get_current_user
from app.modules.auth.models import User

router = APIRouter()


@router.post("/create-order")
async def create_payment_order(
    booking_id: str,
    payment_method: str = "UPI",
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_session),
):
    """Create a payment order with the gateway.

    In production, this integrates with Razorpay/Cashfree.
    For MVP sandbox, we simulate the order creation.
    """
    from app.modules.bookings.service import BookingService

    service = BookingService(db)
    booking = await service.get_booking(booking_id)
    if not booking or booking.user_id != user.id:
        raise HTTPException(status_code=404, detail="Booking not found")
    if booking.status != "PENDING_PAYMENT":
        raise HTTPException(status_code=400, detail="Booking not in payable state")

    # Sandbox: simulate payment order
    import secrets
    order_id = f"order_{secrets.token_hex(12)}"

    return {
        "success": True,
        "data": {
            "order_id": order_id,
            "booking_id": booking.id,
            "amount_minor": booking.total_minor,
            "currency": booking.currency,
            "payment_method": payment_method,
            "status": "CREATED",
            "gateway": "razorpay_sandbox",
        },
    }


@router.post("/verify")
async def verify_payment(
    booking_id: str,
    payment_id: str,
    signature: str = "",
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_session),
):
    """Verify payment completion and confirm booking.

    In production, verifies the gateway signature. For sandbox, auto-confirms.
    """
    from app.modules.bookings.service import BookingService

    service = BookingService(db)
    existing = await service.get_booking(booking_id)
    if not existing or existing.user_id != user.id:
        raise HTTPException(status_code=404, detail="Booking not found")

    try:
        booking = await service.confirm_booking(booking_id)
        return {
            "success": True,
            "data": {
                "booking_id": booking.id,
                "booking_reference": booking.booking_reference,
                "status": booking.status,
                "confirmed_at": booking.confirmed_at.isoformat() if booking.confirmed_at else None,
            },
        }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/webhooks/razorpay")
async def razorpay_webhook(request: Request, db: AsyncSession = Depends(get_async_session)):
    """Receive and process Razorpay payment webhooks.

    Production implementation must:
    1. Verify webhook signature
    2. Check for duplicate events
    3. Process idempotently
    4. Update booking/payment state
    """
    body = await request.json()
    # Log webhook for now
    return {"success": True, "message": "Webhook received"}
