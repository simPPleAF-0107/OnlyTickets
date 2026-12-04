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
import math
import sys
from datetime import datetime, timedelta, timezone
from uuid import uuid4

from sqlalchemy import delete, select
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

from app.modules.bookings.models import Booking  # noqa: E402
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


def _build_stadium_layout() -> tuple[list[dict], list[dict]]:
    """
    Generate the 16 Kalinga Arena sections (4 tiers x 4 sectors) and ~512 radial seats
    matching @venu/venue-engine-core's buildConcertStadiumSeats geometry.
    """
    tiers = [
        {
            "code": "PLATINUM",
            "name": "VIP Pit",
            "tix": "platinum",
            "sec_type": "VIP",
            "rows": ["A", "B"],
            "seats_per_sec": 10,
            "inner_r": 7.4,
            "row_spacing": 1.05,
            "base_y": 0.25,
            "row_elev": 0.18,
            "price_paise": 500000,
            "is_vip": True,
        },
        {
            "code": "GOLD",
            "name": "Gold Lower Bowl",
            "tix": "gold",
            "sec_type": "FLOOR",
            "rows": ["C", "D", "E", "F"],
            "seats_per_sec": 9,
            "inner_r": 11.2,
            "row_spacing": 1.15,
            "base_y": 1.5,
            "row_elev": 0.45,
            "price_paise": 350000,
            "is_vip": False,
        },
        {
            "code": "SILVER",
            "name": "Silver Middle Bowl",
            "tix": "silver",
            "sec_type": "MEZZANINE",
            "rows": ["G", "H", "I", "J"],
            "seats_per_sec": 10,
            "inner_r": 17.6,
            "row_spacing": 1.2,
            "base_y": 4.3,
            "row_elev": 0.55,
            "price_paise": 200000,
            "is_vip": False,
        },
        {
            "code": "GENERAL",
            "name": "General Upper Bowl",
            "tix": "general",
            "sec_type": "BALCONY",
            "rows": ["K", "L", "M"],
            "seats_per_sec": 11,
            "inner_r": 24.4,
            "row_spacing": 1.25,
            "base_y": 7.8,
            "row_elev": 0.65,
            "price_paise": 80000,
            "is_vip": False,
        },
    ]
    sectors = [
        ("North", "N", 0.0, math.pi * 0.5),
        ("East", "E", math.pi * 0.5, math.pi),
        ("South", "S", math.pi, math.pi * 1.5),
        ("West", "W", math.pi * 1.5, math.pi * 2.0),
    ]

    aisle_width = 2.2
    seat_width = 0.54
    stage_radius = 4.4
    catwalk_length = 5.4
    min_step = seat_width + 0.14

    sections: list[dict] = []
    seats_meta: list[dict] = []

    order = 1
    for tier in tiers:
        for sec_name, sec_code, start_a, end_a in sectors:
            full_sec_code = f"{tier['code']}-{sec_code}"
            sections.append(
                {
                    "code": full_sec_code,
                    "name": f"{tier['name']} · {sec_name}",
                    "sec_type": tier["sec_type"],
                    "tix": tier["tix"],
                    "price_paise": tier["price_paise"],
                    "display_order": order,
                    "tier_code": tier["code"],
                    "sector_code": sec_code,
                }
            )
            order += 1

            for r_idx, row_label in enumerate(tier["rows"]):
                r = tier["inner_r"] + r_idx * tier["row_spacing"] + 0.55
                y = tier["base_y"] + r_idx * tier["row_elev"]
                half_aisle = min(0.32, (aisle_width * 0.5) / max(2.0, r))
                u_start = start_a + half_aisle
                u_end = end_a - half_aisle
                u_arc = max(0.15, u_end - u_start)
                arc_len = u_arc * r

                min_ang_step = min_step / r
                max_fit = max(1, int(arc_len // min_step) + 1)
                count = min(tier["seats_per_sec"], max_fit)
                ang_step = max(min_ang_step, u_arc / (count - 1)) if count > 1 else 0.0
                eff_span = ang_step * max(0, count - 1)
                center = (u_start + u_end) * 0.5
                first_theta = center - eff_span * 0.5 if count > 1 else center

                for i in range(count):
                    theta = first_theta + i * ang_step
                    x = r * math.sin(theta)
                    z = r * math.cos(theta)
                    if (
                        tier["is_vip"]
                        and abs(x) < 1.35
                        and z > stage_radius
                        and z < stage_radius + catwalk_length + 1.2
                    ):
                        continue

                    yaw = math.atan2(x, z)
                    seats_meta.append(
                        {
                            "section_code": full_sec_code,
                            "tier_code": tier["code"],
                            "sector_code": sec_code,
                            "tix": tier["tix"],
                            "price_paise": tier["price_paise"],
                            "row_label": row_label,
                            "seat_number": f"{sec_code}{i + 1}",
                            "x": round(x, 4),
                            "y": round(y, 4),
                            "z": round(z, 4),
                            "yaw": round(yaw, 4),
                            "is_accessible": (i == 0 and row_label in ("C", "G")),
                        }
                    )

    return sections, seats_meta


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

    # ── 5B. Second Venue — Kalinga Arena Concert Stadium (~512 seats) ────
    stadium_slug = "kalinga-arena-stadium"
    st_res = await session.execute(select(Venue).where(Venue.slug == stadium_slug))
    stadium_venue = st_res.scalar_one_or_none()
    if not stadium_venue:
        stadium_venue = Venue(
            id=uid(),
            city_id=bbsr.id,
            name="Kalinga Arena — Concert Stadium",
            slug=stadium_slug,
            address="Nayapalli Sports Complex, Bhubaneswar 751012, Odisha, India",
            latitude=20.2896,
            longitude=85.8189,
            timezone="Asia/Kolkata",
            total_capacity=512,
            venue_type="STADIUM",
            description=(
                "Circular 360-degree concert and sports stadium featuring a central stage, "
                "catwalk extension, four stepped seating rings, radial staircases, and open-air roof."
            ),
            facilities=["360° Central Stage", "VIP Pit", "Open-Air Retractable Roof", "F&B Concourse", "Wheelchair Access"],
        )
        session.add(stadium_venue)
        counts["venues"] += 1
        await session.flush()

    st_cfg_concert_res = await session.execute(
        select(VenueConfiguration).where(
            VenueConfiguration.venue_id == stadium_venue.id,
            VenueConfiguration.name == "Concert 360 Central Stage",
        )
    )
    st_concert_cfg = st_cfg_concert_res.scalar_one_or_none()
    if not st_concert_cfg:
        st_concert_cfg = VenueConfiguration(
            id=uid(),
            venue_id=stadium_venue.id,
            name="Concert 360 Central Stage",
            config_type="CONCERT",
            stage_configuration={
                "mode": "CONCERT",
                "stage_radius": 4.4,
                "catwalk_length": 5.4,
                "num_sections": 4,
            },
            environment_settings={
                "open_air": False,
                "bg_color": "#090B12",
            },
            status="ACTIVE",
        )
        session.add(st_concert_cfg)
        await session.flush()

    st_cfg_sports_res = await session.execute(
        select(VenueConfiguration).where(
            VenueConfiguration.venue_id == stadium_venue.id,
            VenueConfiguration.name == "Open-Air Stadium Pitch",
        )
    )
    st_sports_cfg = st_cfg_sports_res.scalar_one_or_none()
    if not st_sports_cfg:
        st_sports_cfg = VenueConfiguration(
            id=uid(),
            venue_id=stadium_venue.id,
            name="Open-Air Stadium Pitch",
            config_type="SPORTS",
            stage_configuration={
                "mode": "SPORTS",
                "stage_radius": 4.4,
                "catwalk_length": 0.0,
                "num_sections": 4,
            },
            environment_settings={
                "open_air": True,
                "bg_color": "#0D1322",
            },
            status="ACTIVE",
        )
        session.add(st_sports_cfg)
        await session.flush()

    st_sections_def, st_seats_def = _build_stadium_layout()
    stadium_sec_map: dict[str, VenueSection] = {}
    for sdef in st_sections_def:
        sec_res = await session.execute(
            select(VenueSection).where(
                VenueSection.venue_id == stadium_venue.id,
                VenueSection.section_code == sdef["code"],
            )
        )
        sec = sec_res.scalar_one_or_none()
        if not sec:
            sec_cap = sum(1 for item in st_seats_def if item["section_code"] == sdef["code"])
            sec = VenueSection(
                id=uid(),
                venue_id=stadium_venue.id,
                name=sdef["name"],
                section_code=sdef["code"],
                section_type=sdef["sec_type"],
                capacity=sec_cap,
                display_order=sdef["display_order"],
            )
            session.add(sec)
            counts["sections"] += 1
            await session.flush()
        stadium_sec_map[sdef["code"]] = sec

    stadium_seats: list[tuple[VenueSeat, dict]] = []
    for sm in st_seats_def:
        sec = stadium_sec_map[sm["section_code"]]
        seat_res = await session.execute(
            select(VenueSeat).where(
                VenueSeat.venue_id == stadium_venue.id,
                VenueSeat.section_id == sec.id,
                VenueSeat.row_label == sm["row_label"],
                VenueSeat.seat_number == sm["seat_number"],
            )
        )
        seat = seat_res.scalar_one_or_none()
        if not seat:
            seat = VenueSeat(
                id=uid(),
                venue_id=stadium_venue.id,
                section_id=sec.id,
                row_label=sm["row_label"],
                seat_number=sm["seat_number"],
                position_x=sm["x"],
                position_y=sm["y"],
                position_z=sm["z"],
                rotation_y=sm["yaw"],
                eye_height=1.2,
                view_target={"x": 0, "y": 2.2, "z": 0},
                is_accessible=sm["is_accessible"],
            )
            session.add(seat)
            counts["seats"] += 1
        stadium_seats.append((seat, sm))

    await session.flush()

    # ── 6. Sample Events + Deterministic Schedules ───────────────────
    now = datetime.now(IST)
    anchor_date = now.replace(hour=19, minute=0, second=0, microsecond=0)

    events_data = [
        {
            "title": "AR Rahman — Infinite Love Tour",
            "slug": "ar-rahman-live",
            "cat": "concerts",
            "venue_kind": "STADIUM_CONCERT",
            "desc": "The Mozart of Madras brings his legendary catalog to life with a full symphony orchestra and spatial visuals.",
            "short": "A once-in-a-lifetime live concert experience",
            "lang": "Hindi",
            "duration": 150,
            "age": None,
            "tags": ["AR Rahman", "Concert", "Live Music", "360 Stage"],
            "cover": "https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?w=1200",
            "starts_offset_days": 7,
            "upcoming_only": False,
        },
        {
            "title": "Pushpa 3: The Rampage",
            "slug": "pushpa-3",
            "cat": "movies",
            "venue_kind": "CINEMA",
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
            "venue_kind": "STADIUM_SPORTS",
            "desc": "Watch Team India take on Australia in a thrilling ODI encounter.",
            "short": "Live international cricket action",
            "lang": "English",
            "duration": 480,
            "age": None,
            "tags": ["Cricket", "ODI", "Live", "Open-Air"],
            "cover": "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=1200",
            "starts_offset_days": 10,
            "upcoming_only": False,
        },
        {
            "title": "Hamlet — Royal Shakespeare Company",
            "slug": "hamlet",
            "cat": "theatre",
            "venue_kind": "CINEMA",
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
            "venue_kind": "CINEMA",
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
            "venue_kind": "STADIUM_CONCERT",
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

    schedule_targets: list[tuple[str, str]] = []
    for edata in events_data:
        cat = categories[edata["cat"]]
        vkind = edata["venue_kind"]
        target_venue = stadium_venue if vkind.startswith("STADIUM") else venue
        target_cfg = (
            st_sports_cfg
            if vkind == "STADIUM_SPORTS"
            else (st_concert_cfg if vkind == "STADIUM_CONCERT" else venue_config)
        )

        ev_res = await session.execute(select(Event).where(Event.slug == edata["slug"]))
        event = ev_res.scalar_one_or_none()
        if not event:
            event = Event(
                id=uid(),
                category_id=cat.id,
                venue_id=target_venue.id,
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
                venue_id=target_venue.id,
                venue_configuration_id=target_cfg.id,
                starts_at=starts_at,
                ends_at=starts_at + timedelta(minutes=edata["duration"]),
                timezone="Asia/Kolkata",
                booking_opens_at=booking_opens,
                status="SCHEDULED",
            )
            session.add(schedule)
            counts["schedules"] += 1
            await session.flush()
        elif vkind.startswith("STADIUM") and schedule.venue_id != target_venue.id:
            # Safely migrate unbooked Phase 2A cinema placeholder inventory to Kalinga Arena
            existing_booking = (
                await session.execute(
                    select(Booking.id).where(Booking.event_schedule_id == schedule.id).limit(1)
                )
            ).scalar_one_or_none()
            if not existing_booking:
                await session.execute(
                    delete(EventSeatInventory).where(
                        EventSeatInventory.event_schedule_id == schedule.id
                    )
                )
                event.venue_id = target_venue.id
                schedule.venue_id = target_venue.id
                schedule.venue_configuration_id = target_cfg.id
                await session.flush()

        schedule_targets.append((schedule.id, vkind))

    # ── 7. Event Pricing + Seat Inventory ────────────────────────────
    price_map = {
        "platinum": 500000,
        "gold": 350000,
        "silver": 200000,
        "general": 80000,
    }

    for schedule_id, vkind in schedule_targets:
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
        if vkind.startswith("STADIUM"):
            for seat, sm in stadium_seats:
                if vkind == "STADIUM_SPORTS" and sm["tier_code"] == "PLATINUM" and sm["sector_code"] == "N":
                    continue
                if seat.id not in existing_seat_ids:
                    session.add(
                        EventSeatInventory(
                            id=uid(),
                            event_schedule_id=schedule_id,
                            venue_seat_id=seat.id,
                            ticket_category_id=tix_cats[sm["tix"]].id,
                            status="AVAILABLE",
                            price_minor=sm["price_paise"],
                        )
                    )
                    counts["inventory"] += 1
        else:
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
