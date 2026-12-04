"""Notification service for OTP SMS and booking confirmation dispatches."""

from __future__ import annotations

import logging
from dataclasses import dataclass

from app.config import settings

logger = logging.getLogger("venu.notifications")


@dataclass
class NotificationResult:
    channel: str
    recipient: str
    delivered: bool
    provider: str


class NotificationService:
    """Dispatches transactional SMS/email notifications.

    In development mode, messages are logged cleanly instead of calling external
    paid SMS/email gateways.
    """

    async def send_otp_sms(self, phone_number: str, otp: str, purpose: str) -> NotificationResult:
        """Deliver a one-time verification code to the user's mobile number."""
        if settings.ENVIRONMENT.value == "development":
            logger.info("[DEV SMS] To=%s Purpose=%s OTP=%s", phone_number, purpose, otp)
            return NotificationResult(
                channel="sms",
                recipient=phone_number,
                delivered=True,
                provider="console",
            )

        logger.warning("No production SMS gateway configured for recipient %s", phone_number)
        return NotificationResult(
            channel="sms",
            recipient=phone_number,
            delivered=False,
            provider="unconfigured",
        )

    async def send_booking_confirmation(
        self,
        *,
        email: str | None,
        phone_number: str | None,
        booking_reference: str,
        event_title: str,
        seat_labels: list[str],
        total_minor: int,
    ) -> list[NotificationResult]:
        """Notify user after payment verification and ticket issuance."""
        results: list[NotificationResult] = []
        amount_inr = total_minor / 100
        seats_str = ", ".join(seat_labels)

        if email:
            logger.info(
                "[BOOKING EMAIL] To=%s Ref=%s Event=%s Seats=[%s] Total=INR %.2f",
                email,
                booking_reference,
                event_title,
                seats_str,
                amount_inr,
            )
            results.append(
                NotificationResult(
                    channel="email",
                    recipient=email,
                    delivered=settings.ENVIRONMENT.value == "development",
                    provider="console" if settings.ENVIRONMENT.value == "development" else "unconfigured",
                )
            )

        if phone_number:
            logger.info(
                "[BOOKING SMS] To=%s Ref=%s Event=%s Seats=[%s]",
                phone_number,
                booking_reference,
                event_title,
                seats_str,
            )
            results.append(
                NotificationResult(
                    channel="sms",
                    recipient=phone_number,
                    delivered=settings.ENVIRONMENT.value == "development",
                    provider="console" if settings.ENVIRONMENT.value == "development" else "unconfigured",
                )
            )

        return results
