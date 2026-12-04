"""End-to-end PostgreSQL integration tests executed against isolated venu_test database."""

from __future__ import annotations

import asyncio
from datetime import datetime, timezone

import httpx
import pytest
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.security import generate_otp, hash_otp
from app.database import Base, get_async_session
from app.main import app
from app.modules.auth.models import OTPVerification
from seed import seed

TEST_DB_URL = "postgresql+asyncpg://postgres:postgres@localhost:5432/venu_test"


@pytest.fixture
async def db_client():
    """Provide an ASGI httpx client wired to an isolated seeded PostgreSQL test database."""
    test_engine = create_async_engine(TEST_DB_URL, echo=False)
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)

    session_factory = async_sessionmaker(
        bind=test_engine, class_=AsyncSession, expire_on_commit=False
    )

    async with session_factory() as s:
        async with s.begin():
            await seed(s)

    async def _override_session():
        async with session_factory() as session:
            try:
                yield session
                await session.commit()
            except Exception:
                await session.rollback()
                raise
            finally:
                await session.close()

    app.dependency_overrides[get_async_session] = _override_session
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
        yield client, session_factory

    app.dependency_overrides.clear()
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
    await test_engine.dispose()


async def _create_verified_user(
    client: httpx.AsyncClient,
    session_factory: async_sessionmaker[AsyncSession],
    *,
    name: str,
    email: str,
    phone: str,
) -> tuple[str, str]:
    reg_res = await client.post(
        "/api/v1/auth/register",
        json={
            "full_name": name,
            "email": email,
            "phone_number": phone,
            "password": "StrongPassword1",
        },
    )
    assert reg_res.status_code == 201, reg_res.text

    # Insert a known OTP directly in test DB to verify full OTP endpoint contract
    otp_code = generate_otp(6)
    async with session_factory() as s:
        async with s.begin():
            ver = OTPVerification(
                phone_number=f"+91{phone}" if not phone.startswith("+") else phone,
                otp_hash=hash_otp(otp_code),
                purpose="REGISTRATION",
                expires_at=datetime(2099, 1, 1, tzinfo=timezone.utc),
            )
            s.add(ver)
            await s.flush()
            ver_id = ver.id

    otp_res = await client.post(
        "/api/v1/auth/otp/verify",
        json={"verification_id": ver_id, "otp": otp_code},
    )
    assert otp_res.status_code == 200, otp_res.text
    token = otp_res.json()["data"]["tokens"]["access_token"]
    user_id = otp_res.json()["data"]["user"]["id"]
    return user_id, token


async def test_discovery_slug_lookup_and_seat_map_from_postgres(db_client):
    client, _ = db_client

    cities_res = await client.get("/api/v1/cities/popular")
    assert cities_res.status_code == 200
    assert len(cities_res.json()["data"]) == 9

    events_res = await client.get("/api/v1/events", params={"q": "Pushpa", "sort": "name"})
    assert events_res.status_code == 200
    events = events_res.json()["data"]
    assert len(events) == 1
    assert events[0]["slug"] == "pushpa-3"

    # Lookup by slug must not raise PostgreSQL UUID cast errors
    detail_res = await client.get("/api/v1/events/pushpa-3")
    assert detail_res.status_code == 200
    assert detail_res.json()["data"]["title"] == "Pushpa 3: The Rampage"

    upcoming_res = await client.get("/api/v1/events/upcoming")
    assert upcoming_res.status_code == 200
    assert any(e["slug"] == "diljit-dosanjh" for e in upcoming_res.json()["data"])

    venue_res = await client.get("/api/v1/venues/venu-cinema-bhubaneswar")
    assert venue_res.status_code == 200
    assert venue_res.json()["data"]["total_capacity"] == 200

    seat_map_res = await client.get("/api/v1/schedules/demo/seat-map")
    assert seat_map_res.status_code == 200
    seat_map = seat_map_res.json()["data"]
    assert seat_map["total_seats"] == 200
    assert seat_map["available_seats"] == 200
    assert len(seat_map["sections"]) == 4


async def test_end_to_end_booking_payment_ticket_and_seat_lock_conflict(db_client):
    client, session_factory = db_client

    _, token_a = await _create_verified_user(
        client, session_factory, name="User A", email="usera@example.com", phone="9876543210"
    )
    _, token_b = await _create_verified_user(
        client, session_factory, name="User B", email="userb@example.com", phone="9876543211"
    )

    headers_a = {"Authorization": f"Bearer {token_a}"}
    headers_b = {"Authorization": f"Bearer {token_b}"}

    # User A saves preferred city & toggles favorites
    city_res = await client.put("/api/v1/auth/me/city", json={"city": "bhubaneswar"}, headers=headers_a)
    assert city_res.status_code == 200
    assert city_res.json()["data"]["name"] == "Bhubaneswar"

    fav_add = await client.post("/api/v1/favorites/ar-rahman-live", headers=headers_a)
    assert fav_add.status_code == 200
    fav_list = await client.get("/api/v1/favorites", headers=headers_a)
    assert len(fav_list.json()["data"]) == 1

    # Inspect live seat map
    sm = (await client.get("/api/v1/schedules/demo/seat-map")).json()["data"]
    schedule_id = sm["schedule_id"]
    target_seats = [sm["seats"][0]["id"], sm["seats"][1]["id"]]

    # User A holds seats
    hold_a = await client.post(
        "/api/v1/bookings/hold",
        json={"schedule_id": schedule_id, "seat_ids": target_seats},
        headers=headers_a,
    )
    assert hold_a.status_code == 201, hold_a.text
    booking_id = hold_a.json()["data"]["booking_id"]

    # User B trying to hold one of the same seats must fail with 409 Conflict
    hold_b = await client.post(
        "/api/v1/bookings/hold",
        json={"schedule_id": schedule_id, "seat_ids": [target_seats[0]]},
        headers=headers_b,
    )
    assert hold_b.status_code == 409

    # Apply promo code server-side
    promo_res = await client.post(
        f"/api/v1/bookings/{booking_id}/promo",
        json={"promo_code": "VENU10"},
        headers=headers_a,
    )
    assert promo_res.status_code == 200
    assert promo_res.json()["data"]["discount_minor"] > 0

    # Create sandbox payment order + verify payment
    order_res = await client.post(
        "/api/v1/payments/create-order",
        json={"booking_id": booking_id, "payment_method": "UPI"},
        headers=headers_a,
    )
    assert order_res.status_code == 200
    order_id = order_res.json()["data"]["order_id"]

    verify_res = await client.post(
        "/api/v1/payments/verify",
        json={"booking_id": booking_id, "payment_id": f"pay_{order_id}"},
        headers=headers_a,
    )
    assert verify_res.status_code == 200
    assert verify_res.json()["data"]["status"] == "CONFIRMED"
    assert len(verify_res.json()["data"]["tickets"]) == 2

    # Confirm tickets persisted & queryable via /tickets/{code}
    ticket_code = verify_res.json()["data"]["tickets"][0]["ticket_code"]
    tkt_res = await client.get(f"/api/v1/tickets/{ticket_code}", headers=headers_a)
    assert tkt_res.status_code == 200
    assert tkt_res.json()["data"]["status"] == "ACTIVE"

    # Seat map reflects 2 seats now SOLD (198 remaining available)
    sm_after = (await client.get(f"/api/v1/schedules/{schedule_id}/seat-map")).json()["data"]
    assert sm_after["available_seats"] == 198

    # Remove favorite cleanup check
    fav_del = await client.delete("/api/v1/favorites/ar-rahman-live", headers=headers_a)
    assert fav_del.status_code == 200
    assert len((await client.get("/api/v1/favorites", headers=headers_a)).json()["data"]) == 0


async def test_stadium_seed_config_and_end_to_end_booking(db_client):
    client, session_factory = db_client

    # Verify Kalinga Arena venue metadata
    venue_res = await client.get("/api/v1/venues/kalinga-arena-stadium")
    assert venue_res.status_code == 200
    venue_data = venue_res.json()["data"]
    assert venue_data["venue_type"] == "STADIUM"
    assert venue_data["total_capacity"] == 512

    # Verify CONCERT stadium schedule seat map & stage config
    sm_res = await client.get("/api/v1/schedules/stadium-demo/seat-map")
    assert sm_res.status_code == 200
    sm = sm_res.json()["data"]
    assert sm["venue_type"] == "STADIUM"
    assert sm["total_seats"] == 512
    assert sm["available_seats"] == 512
    assert len(sm["sections"]) == 16
    assert sm["stage_configuration"]["mode"] == "CONCERT"
    assert sm["environment_settings"]["open_air"] is False

    # Verify SPORTS open-air stadium schedule config
    sp_res = await client.get("/api/v1/schedules/stadium-sports/seat-map")
    assert sp_res.status_code == 200
    sp = sp_res.json()["data"]
    assert sp["stage_configuration"]["mode"] == "SPORTS"
    assert sp["environment_settings"]["open_air"] is True
    assert 400 <= sp["total_seats"] <= 600

    # Verify user can hold and confirm a stadium VIP seat end-to-end
    _, token = await _create_verified_user(
        client, session_factory, name="Stadium Fan", email="fan@example.com", phone="9876500001"
    )
    headers = {"Authorization": f"Bearer {token}"}
    target_seat = sm["seats"][0]["id"]
    hold_res = await client.post(
        "/api/v1/bookings/hold",
        json={"schedule_id": sm["schedule_id"], "seat_ids": [target_seat]},
        headers=headers,
    )
    assert hold_res.status_code == 201, hold_res.text
    booking_id = hold_res.json()["data"]["booking_id"]

    order_res = await client.post(
        "/api/v1/payments/create-order",
        json={"booking_id": booking_id, "payment_method": "UPI"},
        headers=headers,
    )
    assert order_res.status_code == 200
    order_id = order_res.json()["data"]["order_id"]

    verify_res = await client.post(
        "/api/v1/payments/verify",
        json={"booking_id": booking_id, "payment_id": f"pay_{order_id}"},
        headers=headers,
    )
    assert verify_res.status_code == 200
    assert verify_res.json()["data"]["status"] == "CONFIRMED"

    sm_after = (await client.get(f"/api/v1/schedules/{sm['schedule_id']}/seat-map")).json()["data"]
    assert sm_after["available_seats"] == 511

