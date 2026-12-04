"""
OnlyTickets (VENU) — Idempotent Database Seed Script
Populates PostgreSQL with:
  • 9 popular Indian cities (Bhubaneswar + 8 metros)
  • 5 event categories (Movies, Sports, Theatre, Concerts, Events)
  • 4 ticket categories (Platinum, Gold, Silver, General)
  • 1 demo venue (VENU Cinema — Bhubaneswar) with 4 sections & 200 seats
  • 1 active venue configuration
  • 6 published events (5 live booking + 1 upcoming booking_opens_at in future)
  • Event schedules, pricing tiers, and per-seat inventory

Safe to re-run repeatedly: existing rows are looked up by natural unique keys.

Usage:
    python seed.py
"""

from __future__ import annotations

import asyncio
import sys
from datetime import datetime, timedelta, timezone
from uuid import uuid4

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

sys.path.insert(0, ".")

from app.database import async_session_factory, engine  # noqa: E402

# Ensure all ORM models are registered on SQLAlchemy metadata
from app.modules.auth.models import *       # noqa: F401, F403
from app.modules.bookings.models import *   # noqa: F401, F403
from app.modules.events.models import *     # noqa: F401, F403
from app.modules.inventory.models import *  # noqa: F401, F403
from app.modules.locations.models import *  # noqa: F401, F403
from app.modules.payments.models import *   # noqa: F401, F403
from app.modules.tickets.models import *    # noqa: F401, F403
from app.modules.venues.models import *     # noqa: F401, F403

from app.modules.events.models import Category, Event, EventSchedule  # noqa: E402
from app.modules.inventory.models import (  # noqa: E402
    EventPricing,
    EventSeatInventory,
    TicketCategory,
)
from app.modules.locations.models import City  # noqa: E402
from app.modules.venues.models import (  # noqa: E402
    Venue,
    VenueConfiguration,
    VenueSeat,
    VenueSection,
)

IST = timezone(timedelta(hours=5, minutes=30))


def uid() -> str:
    return str(uuid4())


async def seed(session: AsyncSession) -> dict[str, int]:
    """Idempotently populate reference data and demo event inventory."""
    counts = {
        "cities": 0,
        "categories": 0,
        "ticket_categories": 0,
        "venues": 0,
        "sections": 0,
        "seats": 0,
        "events": 0,
        "schedules": 0,
        "pricing": 0,
        "inventory": 0,
    }

    # ── 1. Cities ────────────────────────────────────────────────────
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
        res = await session.execute(select(City).where(City.slug == slug))
        city = res.scalar_one_or_none()
        if not city:
            city = City(
                id=uid(),
                name=name,
                state=state,
                slug=slug,
                latitude=lat,
                longitude=lng,
                is_popular=popular,
                is_active=True,
                display_order=order,
            )
            session.add(city)
            counts["cities"] += 1
        cities[slug] = city
    await session.flush()

    bbsr = cities["bhubaneswar"]

    # ── 2. Categories ────────────────────────────────────────────────
    cats_data = [
        ("Movies", "movies", "🎬", 1),
        ("Sports", "sports", "⚽", 2),
        ("Theatre", "theatre", "🎭", 3),
        ("Concerts", "concerts", "🎵", 4),
        ("Events", "events", "🎪", 5),
    ]
    categories: dict[str, Category] = {}
    for name, slug, icon, order in cats_data:
        res = await session.execute(select(Category).where(Category.slug == slug))
        cat = res.scalar_one_or_none()
        if not cat:
            cat = Category(
                id=uid(),
                name=name,
                slug=slug,
                icon=icon,
                display_order=order,
                is_active=True,
            )
            session.add(cat)
            counts["categories"] += 1
        categories[slug] = cat
    await session.flush()

    # ── 3. Ticket Categories ─────────────────────────────────────────
    tix_data = [
        ("Platinum", "#A855F7", 1),
        ("Gold", "#D9AA43", 2),
        ("Silver", "#6B8CFF", 3),
        ("General", "#36B889", 4),
    ]
    tix_cats: dict[str, TicketCategory] = {}
    for name, color, order in tix_data:
        res = await session.execute(select(TicketCategory).where(TicketCategory.name == name))
        tc = res.scalar_one_or_none()
        if not tc:
            tc = TicketCategory(
                id=uid(),
                name=name,
                color_hex=color,
                display_order=order,
            )
            session.add(tc)
            counts["ticket_categories"] += 1
        tix_cats[name.lower()] = tc
    await session.flush()

    # ── 4. Demo Venue — VENU Cinema Bhubaneswar ──────────────────────
    venue_slug = "venu-cinema-bhubaneswar"
    res = await session.execute(select(Venue).where(Venue.slug == venue_slug))
    venue = res.scalar_one_or_none()
    if not venue:
        venue = Venue(
            id=uid(),
            city_id=bbsr.id,
            name="VENU Cinema — Bhubaneswar",
            slug=venue_slug,
            address="Plot 42, Saheed Nagar, Bhubaneswar 751007, Odisha, India",
            latitude=20.2905,
            longitude=85.8468,
            timezone="Asia/Kolkata",
            total_capacity=200,
            venue_type="CINEMA",
            description=(
                "Flagship OnlyTickets cinema hall with stepped seating, Dolby Atmos acoustics, "
                "and full 3D per-seat point-of-view previews."
            ),
            facilities=["Dolby Atmos", "Recliner Seats", "F&B Counter", "Parking", "Wheelchair Access"],
        )
        session.add(venue)
        counts["venues"] += 1
        await session.flush()

    cfg_res = await session.execute(
        select(VenueConfiguration).where(
            VenueConfiguration.venue_id == venue.id,
            VenueConfiguration.name == "Default Cinema Layout",
        )
    )
    venue_config = cfg_res.scalar_one_or_none()
    if not venue_config:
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

    # ── 5. Sections + 200 Seats ──────────────────────────────────────
    sections_def = [
        {
            "name": "Platinum",
            "code": "PLATINUM",
            "type": "VIP",
            "tix": "platinum",
            "rows": ["A", "B", "C"],
            "seats_per_row": [12, 14, 14],
            "start_z": -6.0,
            "base_y": 0.0,
            "price_paise": 500000,
        },
        {
            "name": "Gold",
            "code": "GOLD",
            "type": "FLOOR",
            "tix": "gold",
            "rows": ["D", "E", "F", "G"],
            "seats_per_row": [14, 14, 14, 14],
            "start_z": -3.0,
            "base_y": 0.6,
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
            "base_y": 1.6,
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
            "base_y": 2.4,
            "price_paise": 80000,
        },
    ]

    all_seats: list[tuple[VenueSeat, str, int]] = []
    for idx, sdef in enumerate(sections_def, start=1):
        sec_res = await session.execute(
            select(VenueSection).where(
                VenueSection.venue_id == venue.id,
                VenueSection.section_code == sdef["code"],
            )
        )
        section = sec_res.scalar_one_or_none()
        if not section:
            section = VenueSection(
                id=uid(),
                venue_id=venue.id,
                name=sdef["name"],
                section_code=sdef["code"],
                section_type=sdef["type"],
                capacity=sum(sdef["seats_per_row"]),
                display_order=idx,
            )
            session.add(section)
            counts["sections"] += 1
            await session.flush()

        for row_idx, row_label in enumerate(sdef["rows"]):
            num_seats = sdef["seats_per_row"][row_idx]
            z = sdef["start_z"] + row_idx * 1.1
            y = row_idx * 0.2 + sdef["base_y"]
            spacing = 0.6
            start_x = -((num_seats - 1) * spacing) / 2

            for i in range(num_seats):
                seat_num = str(i + 1)
                seat_res = await session.execute(
                    select(VenueSeat).where(
                        VenueSeat.venue_id == venue.id,
                        VenueSeat.section_id == section.id,
                        VenueSeat.row_label == row_label,
                        VenueSeat.seat_number == seat_num,
                    )
                )
                seat = seat_res.scalar_one_or_none()
                if not seat:
                    x = start_x + i * spacing
                    seat = VenueSeat(
                        id=uid(),
                        venue_id=venue.id,
                        section_id=section.id,
                        row_label=row_label,
                        seat_number=seat_num,
                        position_x=round(x, 4),
                        position_y=round(y, 4),
                        position_z=round(z, 4),
                        eye_height=1.2,
                        view_target={"x": 0, "y": 2.5, "z": -9},
                        is_accessible=(i == 0 and row_label in ("L", "M")),
                    )
                    session.add(seat)
                    counts["seats"] += 1
                all_seats.append((seat, sdef["tix"], sdef["price_paise"]))

    await session.flush()

    # ── 6. Sample Events + Deterministic Schedules ───────────────────
    now = datetime.now(IST)
    anchor_date = now.replace(hour=19, minute=0, second=0, microsecond=0)

    events_data = [
        {
            "title": "AR Rahman — Infinite Love Tour",
            "slug": "ar-rahman-live",
            "cat": "concerts",
            "desc": "The Mozart of Madras brings his legendary catalog to life with a full symphony orchestra and spatial visuals.",
            "short": "A once-in-a-lifetime live concert experience",
            "lang": "Hindi",
            "duration": 150,
            "age": None,
            "tags": ["AR Rahman", "Concert", "Live Music"],
            "cover": "https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?w=1200",
            "starts_offset_days": 7,
            "upcoming_only": False,
        },
        {
            "title": "Pushpa 3: The Rampage",
            "slug": "pushpa-3",
            "cat": "movies",
            "desc": "The blockbuster saga continues in Dolby Atmos. Experience your seat view in 3D before booking.",
            "short": "Mass action entertainer of the year",
            "lang": "Telugu",
            "duration": 165,
            "age": 16,
            "tags": ["Action", "Dolby Atmos", "Blockbuster"],
            "cover": "https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=1200",
            "starts_offset_days": 3,
            "upcoming_only": False,
        },
        {
            "title": "India vs Australia — ODI Series 2027",
            "slug": "india-vs-australia-odi-2027",
            "cat": "sports",
            "desc": "Watch Team India take on Australia in a thrilling ODI encounter.",
            "short": "Live international cricket action",
            "lang": "English",
            "duration": 480,
            "age": None,
            "tags": ["Cricket", "ODI", "Live"],
            "cover": "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=1200",
            "starts_offset_days": 10,
            "upcoming_only": False,
        },
        {
            "title": "Hamlet — Royal Shakespeare Company",
            "slug": "hamlet",
            "cat": "theatre",
            "desc": "A stunning modern revival of Shakespeare's greatest tragedy on stage.",
            "short": "Shakespeare reimagined for a new generation",
            "lang": "English",
            "duration": 180,
            "age": 12,
            "tags": ["Shakespeare", "Classic", "Drama"],
            "cover": "https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?w=1200",
            "starts_offset_days": 14,
            "upcoming_only": False,
        },
        {
            "title": "TEDx Bhubaneswar 2027",
            "slug": "tedx-bhubaneswar-2027",
            "cat": "events",
            "desc": "Ideas worth spreading. Join innovators and thinkers at TEDx Bhubaneswar's flagship event.",
            "short": "Ideas that inspire and transform",
            "lang": "English",
            "duration": 360,
            "age": None,
            "tags": ["TEDx", "Conference", "Innovation"],
            "cover": "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200",
            "starts_offset_days": 21,
            "upcoming_only": False,
        },
        {
            "title": "Diljit Dosanjh — Dil-Luminati India Tour",
            "slug": "diljit-dosanjh",
            "cat": "concerts",
            "desc": "Tickets open soon! Register your interest for India's biggest stadium concert tour.",
            "short": "Bookings opening soon",
            "lang": "Hindi",
            "duration": 150,
            "age": None,
            "tags": ["Diljit Dosanjh", "Upcoming", "Tour"],
            "cover": "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1200",
            "starts_offset_days": 60,
            "upcoming_only": True,
        },
    ]

    schedule_ids: list[str] = []
    for edata in events_data:
        cat = categories[edata["cat"]]
        ev_res = await session.execute(select(Event).where(Event.slug == edata["slug"]))
        event = ev_res.scalar_one_or_none()
        if not event:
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
            counts["events"] += 1
            await session.flush()

        sched_res = await session.execute(
            select(EventSchedule)
            .where(EventSchedule.event_id == event.id)
            .order_by(EventSchedule.starts_at)
        )
        schedule = sched_res.scalars().first()
        if not schedule:
            starts_at = anchor_date + timedelta(days=edata["starts_offset_days"])
            booking_opens = (
                now + timedelta(days=14)
                if edata["upcoming_only"]
                else now - timedelta(hours=1)
            )
            schedule = EventSchedule(
                id=uid(),
                event_id=event.id,
                venue_id=venue.id,
                venue_configuration_id=venue_config.id,
                starts_at=starts_at,
                ends_at=starts_at + timedelta(minutes=edata["duration"]),
                timezone="Asia/Kolkata",
                booking_opens_at=booking_opens,
                status="SCHEDULED",
            )
            session.add(schedule)
            counts["schedules"] += 1
            await session.flush()
        schedule_ids.append(schedule.id)

    # ── 7. Event Pricing + Seat Inventory ────────────────────────────
    price_map = {
        "platinum": 500000,
        "gold": 350000,
        "silver": 200000,
        "general": 80000,
    }

    for schedule_id in schedule_ids:
        for tix_key, tc in tix_cats.items():
            ep_res = await session.execute(
                select(EventPricing).where(
                    EventPricing.event_schedule_id == schedule_id,
                    EventPricing.ticket_category_id == tc.id,
                )
            )
            if not ep_res.scalar_one_or_none():
                session.add(
                    EventPricing(
                        id=uid(),
                        event_schedule_id=schedule_id,
                        ticket_category_id=tc.id,
                        price_minor=price_map[tix_key],
                        currency="INR",
                        booking_fee_minor=int(price_map[tix_key] * 0.035),
                        tax_rate_bps=1800,
                    )
                )
                counts["pricing"] += 1

        existing_inv_res = await session.execute(
            select(EventSeatInventory.venue_seat_id).where(
                EventSeatInventory.event_schedule_id == schedule_id
            )
        )
        existing_seat_ids = set(existing_inv_res.scalars().all())
        for seat, tix_key, price in all_seats:
            if seat.id not in existing_seat_ids:
                session.add(
                    EventSeatInventory(
                        id=uid(),
                        event_schedule_id=schedule_id,
                        venue_seat_id=seat.id,
                        ticket_category_id=tix_cats[tix_key].id,
                        status="AVAILABLE",
                        price_minor=price,
                    )
                )
                counts["inventory"] += 1

    await session.flush()
    return counts


async def main() -> None:
    print("🌱  Running idempotent seed...")
    async with async_session_factory() as session:
        async with session.begin():
            inserted = await seed(session)
    await engine.dispose()
    print("✅  Seed complete (newly created rows):", inserted)


if __name__ == "__main__":
    asyncio.run(main())
