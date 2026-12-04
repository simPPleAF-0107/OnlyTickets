"""Schedule and seat map API routes."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_async_session
from app.modules.events.models import EventSchedule
from app.modules.inventory.models import EventSeatInventory, EventPricing, TicketCategory
from app.modules.venues.models import VenueSeat, VenueSection

router = APIRouter()


@router.get("/{schedule_id}/seat-map")
async def get_seat_map(schedule_id: str, db: AsyncSession = Depends(get_async_session)):
    """Get complete seat map with inventory for a schedule."""
    # Verify schedule exists
    sched_result = await db.execute(
        select(EventSchedule).where(EventSchedule.id == schedule_id)
    )
    schedule = sched_result.scalar_one_or_none()
    if not schedule:
        raise HTTPException(status_code=404, detail="Schedule not found")

    # Get all inventory with seat and section info
    inv_result = await db.execute(
        select(EventSeatInventory, VenueSeat, VenueSection, TicketCategory)
        .join(VenueSeat, EventSeatInventory.venue_seat_id == VenueSeat.id)
        .join(VenueSection, VenueSeat.section_id == VenueSection.id)
        .join(TicketCategory, EventSeatInventory.ticket_category_id == TicketCategory.id)
        .where(EventSeatInventory.event_schedule_id == schedule_id)
        .order_by(VenueSection.display_order, VenueSeat.row_label, VenueSeat.seat_number)
    )
    rows = inv_result.all()

    # Build section summary
    sections_map: dict[str, dict] = {}
    seats = []

    for inv, seat, section, category in rows:
        if section.id not in sections_map:
            sections_map[section.id] = {
                "id": section.id,
                "name": section.name,
                "section_code": section.section_code,
                "color": category.color_hex,
                "available_count": 0,
                "starting_price_minor": inv.price_minor,
            }
        sec = sections_map[section.id]
        if inv.status == "AVAILABLE":
            sec["available_count"] += 1
        if inv.price_minor < sec["starting_price_minor"]:
            sec["starting_price_minor"] = inv.price_minor

        seats.append({
            "id": seat.id,
            "inventory_id": inv.id,
            "section_id": section.id,
            "row": seat.row_label,
            "number": seat.seat_number,
            "position": {"x": seat.position_x, "y": seat.position_y, "z": seat.position_z},
            "rotation": {"x": seat.rotation_x, "y": seat.rotation_y, "z": seat.rotation_z},
            "eye_height": seat.eye_height,
            "view_target": seat.view_target,
            "status": inv.status,
            "category_id": inv.ticket_category_id,
            "category_color": category.color_hex,
            "category_name": category.name,
            "price_minor": inv.price_minor,
            "is_accessible": seat.is_accessible,
        })

    return {
        "success": True,
        "data": {
            "schedule_id": schedule_id,
            "venue_id": schedule.venue_id,
            "configuration_id": schedule.venue_configuration_id,
            "sections": list(sections_map.values()),
            "seats": seats,
            "total_seats": len(seats),
            "available_seats": sum(1 for s in seats if s["status"] == "AVAILABLE"),
        },
    }
