"""Booking, booking seat, and favorites models."""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import (
    BigInteger,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Booking(Base):
    __tablename__ = "bookings"

    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), index=True)
    event_schedule_id: Mapped[str] = mapped_column(
        ForeignKey("event_schedules.id"), index=True
    )
    booking_reference: Mapped[str] = mapped_column(String(20), unique=True, index=True)
    status: Mapped[str] = mapped_column(String(30), default="PENDING_PAYMENT", index=True)
    # PENDING_PAYMENT, CONFIRMED, PAYMENT_FAILED, EXPIRED, CANCELLED,
    # REFUND_PENDING, PARTIALLY_REFUNDED, REFUNDED
    seat_count: Mapped[int] = mapped_column(Integer)
    subtotal_minor: Mapped[int] = mapped_column(BigInteger)
    fees_minor: Mapped[int] = mapped_column(BigInteger, default=0)
    tax_minor: Mapped[int] = mapped_column(BigInteger, default=0)
    discount_minor: Mapped[int] = mapped_column(BigInteger, default=0)
    total_minor: Mapped[int] = mapped_column(BigInteger)
    currency: Mapped[str] = mapped_column(String(3), default="INR")
    promo_code: Mapped[str | None] = mapped_column(String(50))
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    confirmed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    cancelled_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    cancellation_reason: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    user: Mapped["User"] = relationship("User", back_populates="bookings")
    schedule: Mapped["EventSchedule"] = relationship("EventSchedule", back_populates="bookings")
    seats: Mapped[list["BookingSeat"]] = relationship(back_populates="booking", cascade="all, delete-orphan")
    payments: Mapped[list["Payment"]] = relationship("Payment", back_populates="booking")
    status_history: Mapped[list["BookingStatusHistory"]] = relationship(back_populates="booking", cascade="all, delete-orphan")


class BookingSeat(Base):
    __tablename__ = "booking_seats"

    booking_id: Mapped[str] = mapped_column(ForeignKey("bookings.id", ondelete="CASCADE"), index=True)
    venue_seat_id: Mapped[str] = mapped_column(ForeignKey("venue_seats.id"), index=True)
    event_seat_inventory_id: Mapped[str | None] = mapped_column(
        ForeignKey("event_seat_inventory.id")
    )
    price_minor: Mapped[int] = mapped_column(BigInteger)
    fee_minor: Mapped[int] = mapped_column(BigInteger, default=0)
    ticket_category_id: Mapped[str] = mapped_column(ForeignKey("ticket_categories.id"))

    booking: Mapped["Booking"] = relationship(back_populates="seats")
    seat: Mapped["VenueSeat"] = relationship("VenueSeat")
    category: Mapped["TicketCategory"] = relationship("TicketCategory")
    ticket: Mapped["Ticket | None"] = relationship("Ticket", back_populates="booking_seat", uselist=False)


class BookingStatusHistory(Base):
    __tablename__ = "booking_status_history"

    booking_id: Mapped[str] = mapped_column(ForeignKey("bookings.id", ondelete="CASCADE"), index=True)
    old_status: Mapped[str | None] = mapped_column(String(30))
    new_status: Mapped[str] = mapped_column(String(30))
    reason: Mapped[str | None] = mapped_column(Text)
    actor_id: Mapped[str | None] = mapped_column(String(36))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    booking: Mapped["Booking"] = relationship(back_populates="status_history")


class Favorite(Base):
    __tablename__ = "favorites"
    __table_args__ = (
        UniqueConstraint("user_id", "event_id", name="uq_user_event_favorite"),
    )

    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    event_id: Mapped[str] = mapped_column(ForeignKey("events.id", ondelete="CASCADE"), index=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    user: Mapped["User"] = relationship("User", back_populates="favorites")
    event: Mapped["Event"] = relationship("Event", back_populates="favorites")


from app.modules.auth.models import User  # noqa: E402, F401
from app.modules.events.models import EventSchedule  # noqa: E402, F401
from app.modules.venues.models import VenueSeat  # noqa: E402, F401
from app.modules.inventory.models import TicketCategory  # noqa: E402, F401
from app.modules.payments.models import Payment  # noqa: E402, F401
from app.modules.tickets.models import Ticket  # noqa: E402, F401
