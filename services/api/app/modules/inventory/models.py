"""Inventory and pricing models."""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import (
    BigInteger,
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class TicketCategory(Base):
    __tablename__ = "ticket_categories"

    name: Mapped[str] = mapped_column(String(50))
    color_hex: Mapped[str] = mapped_column(String(7))
    display_order: Mapped[int] = mapped_column(Integer, default=0)
    description: Mapped[str | None] = mapped_column(String(200))


class EventPricing(Base):
    __tablename__ = "event_pricing"

    event_schedule_id: Mapped[str] = mapped_column(
        ForeignKey("event_schedules.id", ondelete="CASCADE"), index=True
    )
    ticket_category_id: Mapped[str] = mapped_column(
        ForeignKey("ticket_categories.id"), index=True
    )
    price_minor: Mapped[int] = mapped_column(BigInteger)  # In paise
    currency: Mapped[str] = mapped_column(String(3), default="INR")
    booking_fee_minor: Mapped[int] = mapped_column(BigInteger, default=0)
    tax_rate_bps: Mapped[int] = mapped_column(Integer, default=1800)  # 18% GST
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)

    schedule: Mapped["EventSchedule"] = relationship("EventSchedule", back_populates="pricing")
    category: Mapped["TicketCategory"] = relationship("TicketCategory")

    @property
    def tax_minor(self) -> int:
        """Calculate tax from base price using basis points."""
        return int(self.price_minor * self.tax_rate_bps / 10000)


class EventSeatInventory(Base):
    __tablename__ = "event_seat_inventory"
    __table_args__ = (
        UniqueConstraint("event_schedule_id", "venue_seat_id", name="uq_schedule_seat"),
    )

    event_schedule_id: Mapped[str] = mapped_column(
        ForeignKey("event_schedules.id", ondelete="CASCADE"), index=True
    )
    venue_seat_id: Mapped[str] = mapped_column(
        ForeignKey("venue_seats.id"), index=True
    )
    ticket_category_id: Mapped[str] = mapped_column(
        ForeignKey("ticket_categories.id"), index=True
    )
    status: Mapped[str] = mapped_column(String(20), default="AVAILABLE", index=True)
    # AVAILABLE, HELD, SOLD, BLOCKED
    hold_expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    hold_token_hash: Mapped[str | None] = mapped_column(String(64))
    booking_id: Mapped[str | None] = mapped_column(ForeignKey("bookings.id"))
    price_minor: Mapped[int] = mapped_column(BigInteger)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    schedule: Mapped["EventSchedule"] = relationship("EventSchedule", back_populates="inventory")
    seat: Mapped["VenueSeat"] = relationship("VenueSeat")
    category: Mapped["TicketCategory"] = relationship("TicketCategory")


from app.modules.events.models import EventSchedule  # noqa: E402, F401
from app.modules.venues.models import VenueSeat  # noqa: E402, F401
