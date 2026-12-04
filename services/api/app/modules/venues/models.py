"""Venue, section, seat, model, configuration, and viewpoint models."""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import (
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Venue(Base):
    __tablename__ = "venues"

    city_id: Mapped[str] = mapped_column(ForeignKey("cities.id"), index=True)
    name: Mapped[str] = mapped_column(String(300))
    slug: Mapped[str] = mapped_column(String(350), unique=True, index=True)
    address: Mapped[str | None] = mapped_column(Text)
    latitude: Mapped[float | None] = mapped_column(Float)
    longitude: Mapped[float | None] = mapped_column(Float)
    timezone: Mapped[str] = mapped_column(String(50), default="Asia/Kolkata")
    total_capacity: Mapped[int | None] = mapped_column(Integer)
    venue_type: Mapped[str] = mapped_column(String(30), default="CINEMA")
    # CINEMA, STADIUM, THEATRE, CONCERT_HALL, ARENA, OUTDOOR
    description: Mapped[str | None] = mapped_column(Text)
    facilities: Mapped[list | None] = mapped_column(JSONB, default=list)
    images: Mapped[list | None] = mapped_column(JSONB, default=list)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    city: Mapped["City"] = relationship("City")
    sections: Mapped[list["VenueSection"]] = relationship(back_populates="venue", cascade="all, delete-orphan")
    seats: Mapped[list["VenueSeat"]] = relationship(back_populates="venue", cascade="all, delete-orphan")
    models: Mapped[list["VenueModel"]] = relationship(back_populates="venue", cascade="all, delete-orphan")
    configurations: Mapped[list["VenueConfiguration"]] = relationship(back_populates="venue", cascade="all, delete-orphan")
    events: Mapped[list] = relationship("Event", back_populates="venue")


class VenueModel(Base):
    __tablename__ = "venue_models"
    __table_args__ = (
        UniqueConstraint("venue_id", "version", name="uq_venue_model_version"),
    )

    venue_id: Mapped[str] = mapped_column(ForeignKey("venues.id", ondelete="CASCADE"), index=True)
    version: Mapped[int] = mapped_column(Integer, default=1)
    model_url: Mapped[str] = mapped_column(Text)
    thumbnail_url: Mapped[str | None] = mapped_column(Text)
    file_size_bytes: Mapped[int | None] = mapped_column(Integer)
    metadata_: Mapped[dict | None] = mapped_column("metadata", JSONB, default=dict)
    validation_status: Mapped[str] = mapped_column(String(20), default="DRAFT")
    # DRAFT, UPLOADED, VALIDATED, PUBLISHED, DEPRECATED
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    venue: Mapped["Venue"] = relationship(back_populates="models")


class VenueSection(Base):
    __tablename__ = "venue_sections"

    venue_id: Mapped[str] = mapped_column(ForeignKey("venues.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(100))
    section_code: Mapped[str] = mapped_column(String(20))
    section_type: Mapped[str] = mapped_column(String(30), default="FLOOR")
    # FLOOR, BALCONY, MEZZANINE, BOX, VIP, GENERAL
    capacity: Mapped[int | None] = mapped_column(Integer)
    display_order: Mapped[int] = mapped_column(Integer, default=0)
    metadata_: Mapped[dict | None] = mapped_column("metadata", JSONB, default=dict)

    venue: Mapped["Venue"] = relationship(back_populates="sections")
    seats: Mapped[list["VenueSeat"]] = relationship(back_populates="section")


class VenueSeat(Base):
    __tablename__ = "venue_seats"
    __table_args__ = (
        UniqueConstraint("venue_id", "section_id", "row_label", "seat_number", name="uq_venue_seat_position"),
    )

    venue_id: Mapped[str] = mapped_column(ForeignKey("venues.id", ondelete="CASCADE"), index=True)
    section_id: Mapped[str] = mapped_column(ForeignKey("venue_sections.id", ondelete="CASCADE"), index=True)
    row_label: Mapped[str] = mapped_column(String(10))
    seat_number: Mapped[str] = mapped_column(String(10))
    position_x: Mapped[float] = mapped_column(Float, default=0.0)
    position_y: Mapped[float] = mapped_column(Float, default=0.0)
    position_z: Mapped[float] = mapped_column(Float, default=0.0)
    rotation_x: Mapped[float] = mapped_column(Float, default=0.0)
    rotation_y: Mapped[float] = mapped_column(Float, default=0.0)
    rotation_z: Mapped[float] = mapped_column(Float, default=0.0)
    eye_height: Mapped[float] = mapped_column(Float, default=1.2)
    view_target: Mapped[dict | None] = mapped_column(JSONB, default=lambda: {"x": 0, "y": 2, "z": 0})
    is_accessible: Mapped[bool] = mapped_column(Boolean, default=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)

    venue: Mapped["Venue"] = relationship(back_populates="seats")
    section: Mapped["VenueSection"] = relationship(back_populates="seats")
    viewpoints: Mapped[list["SeatViewpoint"]] = relationship(back_populates="seat", cascade="all, delete-orphan")


class VenueConfiguration(Base):
    __tablename__ = "venue_configurations"

    venue_id: Mapped[str] = mapped_column(ForeignKey("venues.id", ondelete="CASCADE"), index=True)
    venue_model_id: Mapped[str | None] = mapped_column(ForeignKey("venue_models.id"))
    name: Mapped[str] = mapped_column(String(200))
    config_type: Mapped[str] = mapped_column(String(30), default="CINEMA")
    # CONCERT, SPORTS, CINEMA, THEATRE
    stage_configuration: Mapped[dict | None] = mapped_column(JSONB, default=dict)
    environment_settings: Mapped[dict | None] = mapped_column(JSONB, default=dict)
    version: Mapped[int] = mapped_column(Integer, default=1)
    status: Mapped[str] = mapped_column(String(20), default="DRAFT")
    # DRAFT, ACTIVE, ARCHIVED

    venue: Mapped["Venue"] = relationship(back_populates="configurations")


class SeatViewpoint(Base):
    __tablename__ = "seat_viewpoints"

    venue_seat_id: Mapped[str] = mapped_column(ForeignKey("venue_seats.id", ondelete="CASCADE"), index=True)
    venue_configuration_id: Mapped[str | None] = mapped_column(ForeignKey("venue_configurations.id"))
    model_version: Mapped[int] = mapped_column(Integer, default=1)
    camera_position: Mapped[dict | None] = mapped_column(JSONB)
    camera_rotation: Mapped[dict | None] = mapped_column(JSONB)
    camera_target: Mapped[dict | None] = mapped_column(JSONB)
    fov: Mapped[float] = mapped_column(Float, default=70.0)
    validation_status: Mapped[str] = mapped_column(String(20), default="DRAFT")

    seat: Mapped["VenueSeat"] = relationship(back_populates="viewpoints")


# Forward ref for City
from app.modules.locations.models import City  # noqa: E402, F401
