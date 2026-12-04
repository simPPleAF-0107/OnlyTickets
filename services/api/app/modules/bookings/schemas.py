"""Booking schemas."""

from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class HoldRequest(BaseModel):
    schedule_id: str
    seat_ids: list[str] = Field(min_length=1, max_length=10)


class HoldSeatInfo(BaseModel):
    seat_id: str
    section: str
    row: str
    number: str
    category: str
    price_minor: int


class HoldResponse(BaseModel):
    booking_id: str
    booking_reference: str
    status: str
    hold_expires_at: datetime
    selected_seats: list[HoldSeatInfo]
    subtotal_minor: int
    fees_minor: int
    tax_minor: int
    total_minor: int
    currency: str


class BookingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    booking_reference: str
    status: str
    seat_count: int
    subtotal_minor: int
    fees_minor: int
    tax_minor: int
    discount_minor: int
    total_minor: int
    currency: str
    expires_at: datetime
    confirmed_at: datetime | None
    created_at: datetime


class BookingDetailResponse(BookingResponse):
    seats: list[BookingSeatInfo]
    event_title: str | None = None
    venue_name: str | None = None
    schedule_starts_at: datetime | None = None


class BookingSeatInfo(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    seat_id: str
    section: str
    row: str
    number: str
    category: str
    price_minor: int
