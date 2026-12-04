"""FastAPI application smoke tests covering health, OpenAPI routes, and auth guards."""

from __future__ import annotations

from fastapi.testclient import TestClient

from app.main import app


def test_health_endpoint_returns_healthy():
    with TestClient(app) as client:
        resp = client.get("/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["success"] is True
    assert body["data"]["status"] == "healthy"
    assert "X-Request-ID" in resp.headers


def test_expected_v1_routes_are_registered():
    paths = {route.path for route in app.routes}
    expected = {
        "/api/v1/auth/register",
        "/api/v1/auth/login",
        "/api/v1/auth/otp/send",
        "/api/v1/auth/otp/verify",
        "/api/v1/cities",
        "/api/v1/categories",
        "/api/v1/events",
        "/api/v1/schedules/{schedule_id}/seat-map",
        "/api/v1/bookings/hold",
        "/api/v1/payments/create-order",
        "/api/v1/favorites",
        "/api/v1/favorites/{event_id_or_slug}",
        "/api/v1/tickets/{ticket_code}",
        "/api/v1/admin/events",
        "/api/v1/admin/holds/expire",
    }
    assert expected.issubset(paths)


def test_admin_endpoint_denies_missing_key():
    with TestClient(app) as client:
        resp = client.post("/api/v1/admin/holds/expire")
    assert resp.status_code == 403
    assert resp.json()["success"] is False


def test_booking_hold_requires_bearer_token():
    with TestClient(app) as client:
        resp = client.post(
            "/api/v1/bookings/hold",
            json={"schedule_id": "sched-1", "seat_ids": ["seat-1"]},
        )
    assert resp.status_code == 401
    assert resp.json()["success"] is False
