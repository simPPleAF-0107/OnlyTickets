"""Event and category models."""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import (
    Boolean,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Category(Base):
    __tablename__ = "categories"

    name: Mapped[str] = mapped_column(String(100))
    slug: Mapped[str] = mapped_column(String(120), unique=True, index=True)
    description: Mapped[str | None] = mapped_column(Text)
    icon: Mapped[str | None] = mapped_column(String(50))
    display_order: Mapped[int] = mapped_column(Integer, default=0)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)

    events: Mapped[list["Event"]] = relationship(back_populates="category")


class Event(Base):
    __tablename__ = "events"

    category_id: Mapped[str] = mapped_column(ForeignKey("categories.id"), index=True)
    venue_id: Mapped[str | None] = mapped_column(ForeignKey("venues.id"), index=True)
    organizer_id: Mapped[str | None] = mapped_column(String(36))
    title: Mapped[str] = mapped_column(String(300))
    slug: Mapped[str] = mapped_column(String(350), unique=True, index=True)
    description: Mapped[str | None] = mapped_column(Text)
    short_description: Mapped[str | None] = mapped_column(String(500))
    cover_image_url: Mapped[str | None] = mapped_column(Text)
    gallery: Mapped[list | None] = mapped_column(JSONB, default=list)
    status: Mapped[str] = mapped_column(String(20), default="DRAFT", index=True)
    # DRAFT, PUBLISHED, CANCELLED, COMPLETED, ARCHIVED
    age_limit: Mapped[int | None] = mapped_column(Integer)
    language: Mapped[str | None] = mapped_column(String(50))
    duration_minutes: Mapped[int | None] = mapped_column(Integer)
    tags: Mapped[list | None] = mapped_column(JSONB, default=list)
    min_price_minor: Mapped[int | None] = mapped_column(Integer)  # For display
    max_price_minor: Mapped[int | None] = mapped_column(Integer)
    currency: Mapped[str] = mapped_column(String(3), default="INR")
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    category: Mapped["Category"] = relationship(back_populates="events")
    venue: Mapped["Venue | None"] = relationship("Venue", back_populates="events")
    schedules: Mapped[list["EventSchedule"]] = relationship(back_populates="event", cascade="all, delete-orphan")
    favorites: Mapped[list] = relationship("Favorite", back_populates="event")


class EventSchedule(Base):
    __tablename__ = "event_schedules"

    event_id: Mapped[str] = mapped_column(ForeignKey("events.id", ondelete="CASCADE"), index=True)
    venue_id: Mapped[str] = mapped_column(ForeignKey("venues.id"), index=True)
    venue_configuration_id: Mapped[str | None] = mapped_column(
        ForeignKey("venue_configurations.id")
    )
    starts_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    ends_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    timezone: Mapped[str] = mapped_column(String(50), default="Asia/Kolkata")
    booking_opens_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    booking_closes_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    status: Mapped[str] = mapped_column(String(20), default="SCHEDULED")
    # SCHEDULED, LIVE, COMPLETED, CANCELLED

    event: Mapped["Event"] = relationship(back_populates="schedules")
    pricing: Mapped[list["EventPricing"]] = relationship("EventPricing", back_populates="schedule")
    inventory: Mapped[list["EventSeatInventory"]] = relationship("EventSeatInventory", back_populates="schedule")
    bookings: Mapped[list] = relationship("Booking", back_populates="schedule")


# Avoid circular — import at module level after all classes
from app.modules.venues.models import Venue, VenueConfiguration  # noqa: E402, F401
from app.modules.inventory.models import EventPricing, EventSeatInventory  # noqa: E402, F401
from app.modules.bookings.models import Booking  # noqa: E402, F401
from app.modules.bookings.models import Favorite  # noqa: E402, F401
