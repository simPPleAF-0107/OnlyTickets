"""Real-time WebSocket seat synchronization tests over real PostgreSQL & live uvicorn ASGI."""

from __future__ import annotations

import asyncio
import json
import socket
from datetime import datetime, timedelta, timezone

import httpx
import pytest
import uvicorn
import websockets
from sqlalchemy import update
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.config import settings
from app.core.security import generate_otp, hash_otp
from app.database import Base, get_async_session
from app.main import app
from app.modules.auth.models import OTPVerification
from app.modules.bookings.models import Booking
from app.modules.inventory.models import EventSeatInventory
from app.realtime.manager import seat_ws_manager
from seed import seed

TEST_DB_URL = "postgresql+asyncpg://postgres:postgres@localhost:5432/venu_test"


def _free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return int(s.getsockname()[1])


async def _create_verified_user(
    client: httpx.AsyncClient,
    session_factory: async_sessionmaker[AsyncSession],
    *,
    name: str,
    email: str,
    phone: str,
) -> str:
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

    otp_code = generate_otp(6)
    async with session_factory() as s:
        async with s.begin():
            ver = OTPVerification(
                phone_number=f"+91{phone}",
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
    return otp_res.json()["data"]["tokens"]["access_token"]


async def _recv_until(ws, expected_event: str, timeout: float = 4.0) -> dict:
    deadline = asyncio.get_running_loop().time() + timeout
    while True:
        remaining = max(0.05, deadline - asyncio.get_running_loop().time())
        raw = await asyncio.wait_for(ws.recv(), timeout=remaining)
        msg = json.loads(raw)
        if msg.get("event") == expected_event:
            return msg


async def test_websocket_multi_client_sync_and_commit_atomicity(monkeypatch):
    """
    Verify over live uvicorn + PostgreSQL:
    1. Multiple clients connect to WS /api/v1/ws/schedules/{id} and handle ping/pong.
    2. Committed hold -> SEAT_HELD delivered to all subscribers.
    3. Failed 409 hold (rolled-back transaction) -> ZERO broadcasts emitted.
    4. Committed payment -> SEAT_SOLD delivered to all subscribers.
    5. Expired hold cleanup -> SEAT_RELEASED delivered; closed sockets are evicted.
    """
    monkeypatch.setattr(settings, "ADMIN_API_KEY", "test-admin-secret")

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
    port = _free_port()
    config = uvicorn.Config(app, host="127.0.0.1", port=port, log_level="warning")
    server = uvicorn.Server(config)
    serve_task = asyncio.create_task(server.serve())

    try:
        while not server.started:
            await asyncio.sleep(0.05)

        base_http = f"http://127.0.0.1:{port}"
        async with httpx.AsyncClient(base_url=base_http, timeout=10.0) as client:
            sm_res = await client.get("/api/v1/schedules/stadium-demo/seat-map")
            assert sm_res.status_code == 200
            sm = sm_res.json()["data"]
            schedule_id = sm["schedule_id"]
            seat_1 = sm["seats"][0]["id"]
            seat_2 = sm["seats"][1]["id"]

            token_a = await _create_verified_user(
                client, session_factory, name="WS User A", email="wsa@example.com", phone="9876511111"
            )
            token_b = await _create_verified_user(
                client, session_factory, name="WS User B", email="wsb@example.com", phone="9876522222"
            )

            ws_url = f"ws://127.0.0.1:{port}/api/v1/ws/schedules/{schedule_id}"
            async with websockets.connect(ws_url) as ws_a, websockets.connect(ws_url) as ws_b:
                conn_a = json.loads(await asyncio.wait_for(ws_a.recv(), timeout=3.0))
                conn_b = json.loads(await asyncio.wait_for(ws_b.recv(), timeout=3.0))
                assert conn_a["event"] == "CONNECTED"
                assert conn_b["event"] == "CONNECTED"
                assert await seat_ws_manager.active_client_count(schedule_id) == 2

                await ws_a.send("ping")
                pong = await _recv_until(ws_a, "PONG")
                assert pong["event"] == "PONG"

                # User A holds seat_1 -> BOTH clients receive SEAT_HELD
                hold_a = await client.post(
                    "/api/v1/bookings/hold",
                    json={"schedule_id": schedule_id, "seat_ids": [seat_1]},
                    headers={"Authorization": f"Bearer {token_a}"},
                )
                assert hold_a.status_code == 201
                booking_id_a = hold_a.json()["data"]["booking_id"]

                msg_a = await _recv_until(ws_a, "SEAT_HELD")
                msg_b = await _recv_until(ws_b, "SEAT_HELD")
                assert msg_a["seat_ids"] == [seat_1]
                assert msg_b["seat_ids"] == [seat_1]
                assert msg_b["schedule_id"] == schedule_id

                # User B attempts conflicting hold -> 409 Conflict -> ZERO broadcasts emitted
                conflict_res = await client.post(
                    "/api/v1/bookings/hold",
                    json={"schedule_id": schedule_id, "seat_ids": [seat_1]},
                    headers={"Authorization": f"Bearer {token_b}"},
                )
                assert conflict_res.status_code == 409
                with pytest.raises(asyncio.TimeoutError):
                    await asyncio.wait_for(ws_b.recv(), timeout=0.35)

                # Close ws_a and confirm disconnect leaves only ws_b subscribed
                await ws_a.close()
                await asyncio.sleep(0.15)
                assert await seat_ws_manager.active_client_count(schedule_id) == 1

                # Confirm User A payment -> ws_b receives SEAT_SOLD
                order_res = await client.post(
                    "/api/v1/payments/create-order",
                    json={"booking_id": booking_id_a, "payment_method": "UPI"},
                    headers={"Authorization": f"Bearer {token_a}"},
                )
                order_id = order_res.json()["data"]["order_id"]
                verify_res = await client.post(
                    "/api/v1/payments/verify",
                    json={"booking_id": booking_id_a, "payment_id": f"pay_{order_id}"},
                    headers={"Authorization": f"Bearer {token_a}"},
                )
                assert verify_res.status_code == 200
                sold_msg = await _recv_until(ws_b, "SEAT_SOLD")
                assert sold_msg["seat_ids"] == [seat_1]

                # Hold seat_2 -> force expiry -> admin endpoint -> SEAT_RELEASED
                hold_b2 = await client.post(
                    "/api/v1/bookings/hold",
                    json={"schedule_id": schedule_id, "seat_ids": [seat_2]},
                    headers={"Authorization": f"Bearer {token_b}"},
                )
                assert hold_b2.status_code == 201
                booking_id_b2 = hold_b2.json()["data"]["booking_id"]
                _ = await _recv_until(ws_b, "SEAT_HELD")

                past = datetime.now(timezone.utc) - timedelta(minutes=2)
                async with session_factory() as s:
                    async with s.begin():
                        await s.execute(
                            update(Booking)
                            .where(Booking.id == booking_id_b2)
                            .values(expires_at=past)
                        )
                        await s.execute(
                            update(EventSeatInventory)
                            .where(EventSeatInventory.booking_id == booking_id_b2)
                            .values(hold_expires_at=past)
                        )

                expire_res = await client.post(
                    "/api/v1/admin/holds/expire",
                    headers={"X-Admin-Key": "test-admin-secret"},
                )
                assert expire_res.status_code == 200
                assert expire_res.json()["data"]["expired_bookings"] == 1
                released_msg = await _recv_until(ws_b, "SEAT_RELEASED")
                assert released_msg["seat_ids"] == [seat_2]

            await asyncio.sleep(0.15)
            assert await seat_ws_manager.active_client_count(schedule_id) == 0
    finally:
        server.should_exit = True
        await serve_task
        app.dependency_overrides.clear()
        async with test_engine.begin() as conn:
            await conn.run_sync(Base.metadata.drop_all)
        await test_engine.dispose()
