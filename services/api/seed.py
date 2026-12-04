"""
VENU — Database Seed Script
Populates the database with:
  • 9 cities (Bhubaneswar + 8 metros)
  • 5 event categories
  • 4 ticket categories
  • 1 demo venue (VENU Cinema Bhubaneswar) with ~200 seats
  • 1 venue configuration
  • 5 sample events across categories
  • 5 event schedules
  • Event pricing + seat inventory per schedule

Usage:
    python -m app.seed          (from services/api/)
    python seed.py              (direct)
"""

from __future__ import annotations

import asyncio
import sys
from datetime import datetime, timedelta, timezone
from uuid import uuid4

from sqlalchemy.ext.asyncio import AsyncSession

# Ensure the app package is importable
sys.path.insert(0, ".")

from app.database import async_session_factory, engine, Base  # noqa: E402

# Import ALL models so Base.metadata has them
from app.modules.auth.models import *       # noqa: F401, F403
from app.modules.locations.models import *  # noqa: F401, F403
from app.modules.events.models import *     # noqa: F401, F403
from app.modules.venues.models import *     # noqa: F401, F403
from app.modules.inventory.models import *  # noqa: F401, F403
from app.modules.bookings.models import *   # noqa: F401, F403
from app.modules.payments.models import *   # noqa: F401, F403
from app.modules.tickets.models import *    # noqa: F401, F403

from app.modules.locations.models import City
from app.modules.events.models import Category, Event, EventSchedule
from app.modules.venues.models import (
    Venue, VenueSection, VenueSeat, VenueConfiguration,
)
from app.modules.inventory.models import (
    TicketCategory, EventPricing, EventSeatInventory,
)


def uid() -> str:
    return str(uuid4())


IST = timezone(timedelta(hours=5, minutes=30))


async def seed(session: AsyncSession) -> None:
    print("🌱  Seeding database...")

    # ── 1. Cities ───────────────────────────────────────────────────
    cities_data = [
        ("Bhubaneswar", "Odisha", "bhubaneswar", 20.2961, 85.8245, True, 1),
        ("Mumbai", "Maharashtra", "mumbai", 19.0760, 72.8777, True, 2),
        ("Delhi NCR", "Delhi", "delhi", 28.6139, 77.2090, True, 3),
        ("Bengaluru", "Karnataka", "bengaluru", 12.9716, 77.5946, True, 4),
        ("Hyderabad", "Telangana", "hyderabad", 17.3850, 78.4867, True, 5),
        ("Chennai", "Tamil Nadu", "chennai", 13.0827, 80.2707, True, 6),
        ("Kolkata", "West Bengal", "kolkata", 22.5726, 88.3639, True, 7),
        ("Pune", "Maharashtra", "pune", 18.5204, 73.8567, True, 8),
        ("Ahmedabad", "Gujarat", "ahmedabad", 23.0225, 72.5714, True, 9),
    ]

    cities: dict[str, City] = {}
    for name, state, slug, lat, lng, popular, order in cities_data:
        c = City(id=uid(), name=name, state=state, slug=slug,
                 latitude=lat, longitude=lng, is_popular=popular,
                 is_active=True, display_order=order)
        session.add(c)
        cities[slug] = c
    await session.flush()
    print(f"   ✓ {len(cities)} cities")

    bbsr = cities["bhubaneswar"]

    # ── 2. Categories ───────────────────────────────────────────────
    cats_data = [
        ("Movies", "movies", "🎬", 1),
        ("Sports", "sports", "⚽", 2),
        ("Theatre", "theatre", "🎭", 3),
        ("Concerts", "concerts", "🎵", 4),
        ("Events", "events", "🎪", 5),
    ]
    categories: dict[str, Category] = {}
    for name, slug, icon, order in cats_data:
        cat = Category(id=uid(), name=name, slug=slug, icon=icon,
                       display_order=order, is_active=True)
        session.add(cat)
        categories[slug] = cat
    await session.flush()
    print(f"   ✓ {len(categories)} categories")

    # ── 3. Ticket categories ────────────────────────────────────────
    tix_data = [
        ("Platinum", "#A855F7", 1),
        ("Gold", "#D9AA43", 2),
        ("Silver", "#6B8CFF", 3),
        ("General", "#36B889", 4),
    ]
    tix_cats: dict[str, TicketCategory] = {}
    for name, color, order in tix_data:
        tc = TicketCategory(id=uid(), name=name, color_hex=color,
                            display_order=order)
        session.add(tc)
        tix_cats[name.lower()] = tc
    await session.flush()
    print(f"   ✓ {len(tix_cats)} ticket categories")

    # ── 4. Demo venue — VENU Cinema Bhubaneswar ─────────────────────
    venue = Venue(
        id=uid(),
        city_id=bbsr.id,
        name="VENU Cinema — Bhubaneswar",
        slug="venu-cinema-bhubaneswar",
        address="Plot 42, Saheed Nagar, Bhubaneswar 751007, Odisha, India",
        latitude=20.2905,
        longitude=85.8468,
        timezone="Asia/Kolkata",
        total_capacity=200,
        venue_type="CINEMA",
        description="State-of-the-art cinema with Dolby Atmos, recliners, and an immersive 3D seat selection experience.",
        facilities=["Dolby Atmos", "Recliner Seats", "F&B Counter", "Parking", "Wheelchair Access"],
    )
    session.add(venue)
    await session.flush()

    # Venue configuration
    venue_config = VenueConfiguration(
        id=uid(),
        venue_id=venue.id,
        name="Default Cinema Layout",
        config_type="CINEMA",
        stage_configuration={
            "type": "screen",
            "position": {"x": 0, "y": 2.5, "z": -9},
            "size": {"width": 12, "height": 5},
        },
        environment_settings={
            "ambient_light": 0.3,
            "fog_near": 15,
            "fog_far": 35,
            "bg_color": "#0B0C0F",
        },
        status="ACTIVE",
    )
    session.add(venue_config)
    await session.flush()

    # ── 5. Sections + Seats ─────────────────────────────────────────
    sections_def = [
        {
            "name": "Platinum",
            "code": "PLATINUM",
            "type": "VIP",
            "tix": "platinum",
            "rows": ["A", "B", "C"],
            "seats_per_row": [12, 14, 14],
            "start_z": -6,
            "price_paise": 500000,
        },
        {
            "name": "Gold",
            "code": "GOLD",
            "type": "FLOOR",
            "tix": "gold",
            "rows": ["D", "E", "F", "G"],
            "seats_per_row": [14, 14, 14, 14],
            "start_z": -3,
            "price_paise": 350000,
        },
        {
            "name": "Silver",
            "code": "SILVER",
            "type": "FLOOR",
            "tix": "silver",
            "rows": ["H", "I", "J", "K"],
            "seats_per_row": [15, 15, 15, 15],
            "start_z": 1.5,
            "price_paise": 200000,
        },
        {
            "name": "General",
            "code": "GENERAL",
            "type": "GENERAL",
            "tix": "general",
            "rows": ["L", "M", "N"],
            "seats_per_row": [15, 15, 14],
            "start_z": 5.5,
            "price_paise": 80000,
        },
    ]

    all_seats: list[tuple[VenueSeat, str, int]] = []  # (seat, tix_key, price)
    total_seat_count = 0

    for sdef in sections_def:
        section = VenueSection(
            id=uid(),
            venue_id=venue.id,
            name=sdef["name"],
            section_code=sdef["code"],
            section_type=sdef["type"],
            capacity=sum(sdef["seats_per_row"]),
            display_order=sections_def.index(sdef) + 1,
        )
        session.add(section)
        await session.flush()

        y_base = (
            0 if sdef["code"] == "PLATINUM"
            else 0.6 if sdef["code"] == "GOLD"
            else 1.6 if sdef["code"] == "SILVER"
            else 2.4
        )

        for row_idx, row_label in enumerate(sdef["rows"]):
            num_seats = sdef["seats_per_row"][row_idx]
            z = sdef["start_z"] + row_idx * 1.1
            y = row_idx * 0.2 + y_base
            spacing = 0.6
            start_x = -((num_seats - 1) * spacing) / 2

            for i in range(num_seats):
                x = start_x + i * spacing
                seat = VenueSeat(
                    id=uid(),
                    venue_id=venue.id,
                    section_id=section.id,
                    row_label=row_label,
                    seat_number=str(i + 1),
                    position_x=round(x, 4),
                    position_y=round(y, 4),
                    position_z=round(z, 4),
                    eye_height=1.2,
                    view_target={"x": 0, "y": 2.5, "z": -9},
                    is_accessible=(i == 0 and row_label in ("L", "M")),
                )
                session.add(seat)
                all_seats.append((seat, sdef["tix"], sdef["price_paise"]))
                total_seat_count += 1

    await session.flush()
    print(f"   ✓ 1 venue, 4 sections, {total_seat_count} seats")

    # ── 6. Sample Events ────────────────────────────────────────────
    now = datetime.now(IST)

    events_data = [
        {
            "title": "Pushpa 3: The Rampage",
            "slug": "pushpa-3-the-rampage",
            "cat": "movies",
            "desc": "The blockbuster saga continues. Pushpa Raj returns with higher stakes, deadlier enemies, and unstoppable style.",
            "short": "Mass action entertainer of the year",
            "lang": "Telugu",
            "duration": 165,
            "age": 16,
            "tags": ["Action", "Drama", "Blockbuster"],
            "cover": "https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=1200",
            "starts_offset_days": 3,
        },
        {
            "title": "India vs Australia — ODI Series 2027",
            "slug": "india-vs-australia-odi-2027",
            "cat": "sports",
            "desc": "The fierce cricket rivalry returns. Watch Team India take on Australia in a thrilling ODI encounter.",
            "short": "Live cricket at its finest",
            "lang": "English",
            "duration": 480,
            "age": None,
            "tags": ["Cricket", "ODI", "Live"],
            "cover": "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=1200",
            "starts_offset_days": 10,
        },
        {
            "title": "Hamlet — Royal Shakespeare Company",
            "slug": "hamlet-royal-shakespeare-bbsr",
            "cat": "theatre",
            "desc": "A stunning modern revival of Shakespeare's greatest tragedy, performed by the renowned Royal Shakespeare Company.",
            "short": "Shakespeare reimagined for a new generation",
            "lang": "English",
            "duration": 180,
            "age": 12,
            "tags": ["Shakespeare", "Classic", "Drama"],
            "cover": "https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?w=1200",
            "starts_offset_days": 14,
        },
        {
            "title": "AR Rahman — Jai Ho World Tour",
            "slug": "ar-rahman-jai-ho-tour-bbsr",
            "cat": "concerts",
            "desc": "The Mozart of Madras brings his legendary catalog to life. An evening of iconic music, breathtaking visuals, and pure magic.",
            "short": "A once-in-a-lifetime musical experience",
            "lang": "Hindi",
            "duration": 150,
            "age": None,
            "tags": ["AR Rahman", "Live Music", "World Tour"],
            "cover": "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=1200",
            "starts_offset_days": 7,
        },
        {
            "title": "TEDx Bhubaneswar 2027",
            "slug": "tedx-bhubaneswar-2027",
            "cat": "events",
            "desc": "Ideas worth spreading. Join thought leaders, innovators, and changemakers at TEDx Bhubaneswar's flagship conference.",
            "short": "Ideas that inspire and transform",
            "lang": "English",
            "duration": 360,
            "age": None,
            "tags": ["TEDx", "Conference", "Innovation"],
            "cover": "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200",
            "starts_offset_days": 21,
        },
    ]

    schedule_ids: list[str] = []

    for edata in events_data:
        cat = categories[edata["cat"]]
        event = Event(
            id=uid(),
            category_id=cat.id,
            venue_id=venue.id,
            title=edata["title"],
            slug=edata["slug"],
            description=edata["desc"],
            short_description=edata["short"],
            cover_image_url=edata["cover"],
            status="PUBLISHED",
            age_limit=edata["age"],
            language=edata["lang"],
            duration_minutes=edata["duration"],
            tags=edata["tags"],
            min_price_minor=80000,
            max_price_minor=500000,
            currency="INR",
            published_at=now,
        )
        session.add(event)
        await session.flush()

        starts_at = now + timedelta(days=edata["starts_offset_days"],
                                    hours=19)  # 7 PM IST
        schedule = EventSchedule(
            id=uid(),
            event_id=event.id,
            venue_id=venue.id,
            venue_configuration_id=venue_config.id,
            starts_at=starts_at,
            ends_at=starts_at + timedelta(minutes=edata["duration"]),
            timezone="Asia/Kolkata",
            booking_opens_at=now - timedelta(hours=1),
            status="SCHEDULED",
        )
        session.add(schedule)
        await session.flush()
        schedule_ids.append(schedule.id)

    print(f"   ✓ {len(events_data)} events, {len(schedule_ids)} schedules")

    # ── 7. Event Pricing + Seat Inventory ───────────────────────────
    total_inventory = 0

    for schedule_id in schedule_ids:
        # Pricing per ticket category
        for tix_key, tc in tix_cats.items():
            price_map = {
                "platinum": 500000,
                "gold": 350000,
                "silver": 200000,
                "general": 80000,
            }
            ep = EventPricing(
                id=uid(),
                event_schedule_id=schedule_id,
                ticket_category_id=tc.id,
                price_minor=price_map[tix_key],
                currency="INR",
                booking_fee_minor=int(price_map[tix_key] * 0.035),
                tax_rate_bps=1800,
            )
            session.add(ep)

        # Inventory: one record per seat per schedule
        for seat, tix_key, price in all_seats:
            inv = EventSeatInventory(
                id=uid(),
                event_schedule_id=schedule_id,
                venue_seat_id=seat.id,
                ticket_category_id=tix_cats[tix_key].id,
                status="AVAILABLE",
                price_minor=price,
            )
            session.add(inv)
            total_inventory += 1

    await session.flush()
    print(f"   ✓ {len(schedule_ids) * 4} pricing records")
    print(f"   ✓ {total_inventory} seat inventory records")


async def main() -> None:
    print("🔗  Creating tables...")
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    print("   ✓ Tables created")

    async with async_session_factory() as session:
        async with session.begin():
            await seed(session)

    await engine.dispose()
    print("\n✅  Seed complete!")


if __name__ == "__main__":
    asyncio.run(main())
