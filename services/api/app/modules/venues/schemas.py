"""Venue schemas."""

from __future__ import annotations

from pydantic import BaseModel, ConfigDict


class VenueResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    slug: str
    city_id: str
    address: str | None
    venue_type: str
    total_capacity: int | None
    description: str | None
    facilities: list | None
    images: list | None


class VenueSectionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    section_code: str
    section_type: str
    capacity: int | None
    display_order: int


class VenueSeatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    section_id: str
    row_label: str
    seat_number: str
    position_x: float
    position_y: float
    position_z: float
    rotation_x: float
    rotation_y: float
    rotation_z: float
    eye_height: float
    view_target: dict | None
    is_accessible: bool


class SeatViewpointResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    venue_seat_id: str
    camera_position: dict | None
    camera_rotation: dict | None
    camera_target: dict | None
    fov: float


class SeatMapResponse(BaseModel):
    schedule_id: str
    venue_model_version: int | None
    configuration_id: str | None
    sections: list[SeatMapSectionInfo]
    seats: list[SeatMapSeatInfo]


class SeatMapSectionInfo(BaseModel):
    id: str
    name: str
    section_code: str
    color: str
    available_count: int
    starting_price_minor: int


class SeatMapSeatInfo(BaseModel):
    id: str
    inventory_id: str
    section_id: str
    row: str
    number: str
    position: dict
    rotation: dict
    status: str
    category_id: str
    price_minor: int
