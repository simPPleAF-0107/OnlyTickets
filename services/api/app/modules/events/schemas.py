"""Event schemas."""

from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class CategoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    slug: str
    description: str | None
    icon: str | None
    display_order: int


class EventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    slug: str
    short_description: str | None
    cover_image_url: str | None
    status: str
    category_id: str
    venue_id: str | None
    age_limit: int | None
    language: str | None
    duration_minutes: int | None
    min_price_minor: int | None
    max_price_minor: int | None
    currency: str
    tags: list | None
    created_at: datetime
    category_name: str | None = None
    category_slug: str | None = None
    venue_name: str | None = None
    venue_slug: str | None = None
    city_name: str | None = None
    next_schedule_id: str | None = None
    next_starts_at: datetime | None = None
    booking_opens_at: datetime | None = None
    is_upcoming: bool = False


class EventDetailResponse(EventResponse):
    description: str | None
    gallery: list | None
    published_at: datetime | None


class EventScheduleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    event_id: str
    venue_id: str
    starts_at: datetime
    ends_at: datetime | None
    timezone: str
    booking_opens_at: datetime | None
    booking_closes_at: datetime | None
    status: str


class EventCreateRequest(BaseModel):
    title: str = Field(min_length=3, max_length=300)
    category_id: str
    venue_id: str | None = None
    description: str | None = None
    short_description: str | None = None
    cover_image_url: str | None = None
    age_limit: int | None = None
    language: str | None = None
    duration_minutes: int | None = None
    tags: list[str] | None = None
