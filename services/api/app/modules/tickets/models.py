"""Ticket models."""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Ticket(Base):
    __tablename__ = "tickets"

    booking_seat_id: Mapped[str] = mapped_column(
        ForeignKey("booking_seats.id", ondelete="CASCADE"), unique=True, index=True
    )
    ticket_code: Mapped[str] = mapped_column(String(20), unique=True, index=True)
    qr_data_hash: Mapped[str] = mapped_column(Text)
    status: Mapped[str] = mapped_column(String(20), default="ACTIVE")
    # ACTIVE, USED, CANCELLED, EXPIRED
    issued_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    checked_in_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    checked_in_by: Mapped[str | None] = mapped_column(String(36))

    booking_seat: Mapped["BookingSeat"] = relationship("BookingSeat", back_populates="ticket")


from app.modules.bookings.models import BookingSeat  # noqa: E402, F401
