"""Batch 1 Razorpay SDK, HMAC-SHA256 verification, ownership & duplicate confirmation tests."""

from __future__ import annotations

from datetime import datetime, timezone

import httpx
import pytest
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.config import Environment, settings
from app.core.security import generate_otp, hash_otp
from app.database import Base, get_async_session
from app.main import app
from app.modules.auth.models import OTPVerification
from app.modules.bookings.models import Booking
from app.modules.payments.models import Payment
from app.modules.payments.service import compute_payment_signature
from app.modules.tickets.models import Ticket
from seed import seed

TEST_DB_URL = "postgresql+asyncpg://postgres:postgres@localhost:5432/venu_test"


class _FakeOrdersApi:
    def __init__(self, expected_amount: list[int], calls: list[dict]) -> None:
        self._expected_amount = expected_amount
        self._calls = calls

    def create(self, data: dict) -> dict:
        self._calls.append(data)
        self._expected_amount.append(data["amount"])
        return {
            "id": "order_RzpTest123456",
            "entity": "order",
            "amount": data["amount"],
            "currency": data["currency"],
            "receipt": data["receipt"],
            "status": "created",
        }


class _FakePaymentsApi:
    def __init__(self, payment_override: dict | None = None) -> None:
        self._override = payment_override or {}

    def fetch(self, payment_id: str) -> dict:
        base = {
            "id": payment_id,
            "entity": "payment",
            "order_id": "order_RzpTest123456",
            "amount": 500000,
            "currency": "INR",
            "status": "captured",
            "method": "upi",
        }
        base.update(self._override)
        return base


class _FakeRazorpayClient:
    def __init__(self, auth=None, *, payment_override: dict | None = None, order_calls=None):
        self.auth = auth
        self._amounts: list[int] = []
        self.order = _FakeOrdersApi(self._amounts, order_calls if order_calls is not None else [])
        self.payment = _FakePaymentsApi(payment_override=payment_override)


@pytest.fixture
async def payment_test_env(monkeypatch):
    """Set up an isolated seeded PostgreSQL venu_test client and ensure Razorpay defaults clean."""
    monkeypatch.setattr(settings, "RAZORPAY_KEY_ID", "")
    monkeypatch.setattr(settings, "RAZORPAY_KEY_SECRET", "")
    monkeypatch.setattr(settings, "ENVIRONMENT", Environment.DEVELOPMENT)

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


async def _verified_user_token(
    client: httpx.AsyncClient,
    session_factory: async_sessionmaker[AsyncSession],
    *,
    name: str,
    email: str,
    phone: str,
) -> str:
    reg = await client.post(
        "/api/v1/auth/register",
        json={
            "full_name": name,
            "email": email,
            "phone_number": phone,
            "password": "StrongPassword1",
        },
    )
    assert reg.status_code == 201
    otp = generate_otp(6)
    async with session_factory() as s:
        async with s.begin():
            ver = OTPVerification(
                phone_number=f"+91{phone}",
                otp_hash=hash_otp(otp),
                purpose="REGISTRATION",
                expires_at=datetime(2099, 1, 1, tzinfo=timezone.utc),
            )
            s.add(ver)
            await s.flush()
            ver_id = ver.id
    vr = await client.post("/api/v1/auth/otp/verify", json={"verification_id": ver_id, "otp": otp})
    assert vr.status_code == 200
    return vr.json()["data"]["tokens"]["access_token"]


async def _create_hold(client: httpx.AsyncClient, token: str, seat_idx: int = 0) -> dict:
    sm = (await client.get("/api/v1/schedules/demo/seat-map")).json()["data"]
    seat_id = sm["seats"][seat_idx]["id"]
    res = await client.post(
        "/api/v1/bookings/hold",
        json={"schedule_id": sm["schedule_id"], "seat_ids": [seat_id]},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res.status_code == 201, res.text
    return res.json()["data"]


async def test_razorpay_sdk_order_and_hmac_verification(payment_test_env, monkeypatch):
    client, session_factory = payment_test_env
    token = await _verified_user_token(
        client, session_factory, name="RZP Buyer", email="rzp1@example.com", phone="9876000001"
    )
    headers = {"Authorization": f"Bearer {token}"}
    hold = await _create_hold(client, token, seat_idx=0)
    booking_id = hold["booking_id"]
    total_minor = hold["total_minor"]

    monkeypatch.setattr(settings, "RAZORPAY_KEY_ID", "rzp_test_key_123")
    monkeypatch.setattr(settings, "RAZORPAY_KEY_SECRET", "rzp_test_secret_abc")

    order_calls: list[dict] = []
    fake_client = _FakeRazorpayClient(
        payment_override={"amount": total_minor, "currency": "INR", "status": "captured"},
        order_calls=order_calls,
    )
    monkeypatch.setattr("app.modules.payments.service.razorpay.Client", lambda auth=None: fake_client)

    order_res = await client.post(
        "/api/v1/payments/create-order",
        json={"booking_id": booking_id, "payment_method": "UPI"},
        headers=headers,
    )
    assert order_res.status_code == 200, order_res.text
    order_data = order_res.json()["data"]
    assert order_data["order_id"] == "order_RzpTest123456"
    assert order_data["gateway"] == "razorpay"
    assert order_data["sandbox_mode"] is False
    assert order_data["razorpay_key_id"] == "rzp_test_key_123"
    assert "rzp_test_secret_abc" not in order_res.text
    assert len(order_calls) == 1
    assert order_calls[0]["amount"] == total_minor

    # Re-calling create-order for same payable booking reuses CREATED order cleanly
    order_res2 = await client.post(
        "/api/v1/payments/create-order",
        json={"booking_id": booking_id, "payment_method": "CARD"},
        headers=headers,
    )
    assert order_res2.status_code == 200
    assert order_res2.json()["data"]["order_id"] == "order_RzpTest123456"
    assert len(order_calls) == 1

    # Invalid & empty HMAC signatures must fail cleanly
    for bad_sig in ["", "tampered-signature-hex"]:
        bad_verify = await client.post(
            "/api/v1/payments/verify",
            json={
                "booking_id": booking_id,
                "razorpay_order_id": "order_RzpTest123456",
                "razorpay_payment_id": "pay_RzpLive777",
                "razorpay_signature": bad_sig,
            },
            headers=headers,
        )
        assert bad_verify.status_code == 400

    # Booking must still be PENDING_PAYMENT with 0 tickets
    async with session_factory() as s:
        b = (await s.execute(select(Booking).where(Booking.id == booking_id))).scalar_one()
        assert b.status == "PENDING_PAYMENT"
        tkt_count = len((await s.execute(select(Ticket))).scalars().all())
        assert tkt_count == 0

    # Valid server-computed HMAC-SHA256 signature succeeds
    valid_sig = compute_payment_signature("order_RzpTest123456", "pay_RzpLive777", "rzp_test_secret_abc")
    ok_verify = await client.post(
        "/api/v1/payments/verify",
        json={
            "booking_id": booking_id,
            "razorpay_order_id": "order_RzpTest123456",
            "razorpay_payment_id": "pay_RzpLive777",
            "razorpay_signature": valid_sig,
        },
        headers=headers,
    )
    assert ok_verify.status_code == 200, ok_verify.text
    assert ok_verify.json()["data"]["status"] == "CONFIRMED"
    assert ok_verify.json()["data"]["gateway"] == "razorpay"
    assert len(ok_verify.json()["data"]["tickets"]) == 1

    # Persisted payment reflects verified capture
    async with session_factory() as s:
        pay = (await s.execute(select(Payment).where(Payment.booking_id == booking_id))).scalar_one()
        assert pay.status == "CAPTURED"
        assert pay.signature_verified is True
        assert pay.provider_order_id == "order_RzpTest123456"
        assert pay.provider_payment_id == "pay_RzpLive777"

    # Duplicate confirmation must return 409 and issue no extra tickets
    dup_verify = await client.post(
        "/api/v1/payments/verify",
        json={
            "booking_id": booking_id,
            "razorpay_order_id": "order_RzpTest123456",
            "razorpay_payment_id": "pay_RzpLive777",
            "razorpay_signature": valid_sig,
        },
        headers=headers,
    )
    assert dup_verify.status_code == 409
    async with session_factory() as s:
        assert len((await s.execute(select(Ticket))).scalars().all()) == 1


async def test_razorpay_rejects_tampered_amount_currency_order_and_ownership(payment_test_env, monkeypatch):
    client, session_factory = payment_test_env
    token_a = await _verified_user_token(
        client, session_factory, name="Owner A", email="ownera@example.com", phone="9876000010"
    )
    token_b = await _verified_user_token(
        client, session_factory, name="Attacker B", email="attackerb@example.com", phone="9876000011"
    )
    headers_a = {"Authorization": f"Bearer {token_a}"}
    headers_b = {"Authorization": f"Bearer {token_b}"}

    hold = await _create_hold(client, token_a, seat_idx=2)
    booking_id = hold["booking_id"]
    total_minor = hold["total_minor"]

    monkeypatch.setattr(settings, "RAZORPAY_KEY_ID", "rzp_test_key_123")
    monkeypatch.setattr(settings, "RAZORPAY_KEY_SECRET", "rzp_test_secret_abc")

    # Wrong owner creating order must receive 403
    bad_owner_ord = await client.post(
        "/api/v1/payments/create-order",
        json={"booking_id": booking_id, "payment_method": "UPI"},
        headers=headers_b,
    )
    assert bad_owner_ord.status_code == 403

    # Create legitimate order for owner A
    fake_client_tampered_gateway = _FakeRazorpayClient(
        payment_override={"amount": 100, "currency": "INR", "status": "captured"},
    )
    monkeypatch.setattr(
        "app.modules.payments.service.razorpay.Client", lambda auth=None: fake_client_tampered_gateway
    )
    ord_res = await client.post(
        "/api/v1/payments/create-order",
        json={"booking_id": booking_id, "payment_method": "UPI"},
        headers=headers_a,
    )
    assert ord_res.status_code == 200
    sig = compute_payment_signature("order_RzpTest123456", "pay_Tamper1", "rzp_test_secret_abc")

    # Wrong owner attempting verify must receive 403
    bad_owner_verify = await client.post(
        "/api/v1/payments/verify",
        json={
            "booking_id": booking_id,
            "order_id": "order_RzpTest123456",
            "payment_id": "pay_Tamper1",
            "signature": sig,
        },
        headers=headers_b,
    )
    assert bad_owner_verify.status_code == 403

    # Gateway returning tampered payment amount (100 != total_minor) rejected even with valid HMAC!
    tampered_gw_res = await client.post(
        "/api/v1/payments/verify",
        json={
            "booking_id": booking_id,
            "order_id": "order_RzpTest123456",
            "payment_id": "pay_Tamper1",
            "signature": sig,
        },
        headers=headers_a,
    )
    assert tampered_gw_res.status_code == 400
    assert "amount mismatch" in tampered_gw_res.text.lower()

    # Restoring matching gateway amount still rejects client-tampered amount_minor or wrong currency
    fake_client_tampered_gateway.payment = _FakePaymentsApi(
        {"amount": total_minor, "currency": "INR", "status": "captured"}
    )
    bad_amt = await client.post(
        "/api/v1/payments/verify",
        json={
            "booking_id": booking_id,
            "order_id": "order_RzpTest123456",
            "payment_id": "pay_Tamper1",
            "signature": sig,
            "amount_minor": 100,
        },
        headers=headers_a,
    )
    assert bad_amt.status_code == 400

    bad_cur = await client.post(
        "/api/v1/payments/verify",
        json={
            "booking_id": booking_id,
            "order_id": "order_RzpTest123456",
            "payment_id": "pay_Tamper1",
            "signature": sig,
            "currency": "USD",
        },
        headers=headers_a,
    )
    assert bad_cur.status_code == 400


async def test_sandbox_preserved_and_requires_existing_order_and_blocks_production_bypass(
    payment_test_env, monkeypatch
):
    client, session_factory = payment_test_env
    token = await _verified_user_token(
        client, session_factory, name="Sandbox User", email="sbx@example.com", phone="9876000022"
    )
    headers = {"Authorization": f"Bearer {token}"}
    hold = await _create_hold(client, token, seat_idx=4)
    booking_id = hold["booking_id"]

    # Production environment with missing Razorpay keys cannot fall back to sandbox
    monkeypatch.setattr(settings, "ENVIRONMENT", Environment.PRODUCTION)
    prod_res = await client.post(
        "/api/v1/payments/create-order",
        json={"booking_id": booking_id, "payment_method": "UPI"},
        headers=headers,
    )
    assert prod_res.status_code == 502

    # Back to development sandbox: calling /verify without /create-order must fail
    monkeypatch.setattr(settings, "ENVIRONMENT", Environment.DEVELOPMENT)
    no_order = await client.post(
        "/api/v1/payments/verify",
        json={"booking_id": booking_id, "payment_id": "pay_forged"},
        headers=headers,
    )
    assert no_order.status_code == 400

    # Create sandbox order and verify cleanly
    sbx_ord = await client.post(
        "/api/v1/payments/create-order",
        json={"booking_id": booking_id, "payment_method": "UPI"},
        headers=headers,
    )
    assert sbx_ord.status_code == 200
    assert sbx_ord.json()["data"]["gateway"] == "razorpay_sandbox"
    assert sbx_ord.json()["data"]["sandbox_mode"] is True
    order_id = sbx_ord.json()["data"]["order_id"]

    # Bad signature supplied explicitly in sandbox is rejected
    bad_sbx = await client.post(
        "/api/v1/payments/verify",
        json={
            "booking_id": booking_id,
            "order_id": order_id,
            "payment_id": "pay_sbx_1",
            "signature": "bad-sig",
        },
        headers=headers,
    )
    assert bad_sbx.status_code == 400

    ok_sbx = await client.post(
        "/api/v1/payments/verify",
        json={"booking_id": booking_id, "order_id": order_id, "payment_id": "pay_sbx_1"},
        headers=headers,
    )
    assert ok_sbx.status_code == 200
    assert ok_sbx.json()["data"]["status"] == "CONFIRMED"
