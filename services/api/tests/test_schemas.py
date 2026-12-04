"""Unit tests for Pydantic validation schemas and pagination helpers."""

from __future__ import annotations

import pytest
from pydantic import ValidationError

from app.core.pagination import paginate
from app.modules.auth.schemas import RegisterRequest
from app.modules.bookings.schemas import HoldRequest


def test_register_request_normalizes_indian_mobile():
    req = RegisterRequest(
        full_name="Aarav Patnaik",
        email="aarav@example.com",
        phone_number="9876543210",
        password="StrongPassword1",
    )
    assert req.phone_number == "+919876543210"


def test_register_request_rejects_invalid_mobile_and_weak_password():
    with pytest.raises(ValidationError):
        RegisterRequest(
            full_name="Aarav",
            email="aarav@example.com",
            phone_number="12345",
            password="StrongPassword1",
        )

    with pytest.raises(ValidationError):
        RegisterRequest(
            full_name="Aarav",
            email="aarav@example.com",
            phone_number="9876543210",
            password="weakpassword",
        )


def test_hold_request_enforces_seat_bounds():
    req = HoldRequest(schedule_id="sched-1", seat_ids=["s1", "s2"])
    assert len(req.seat_ids) == 2

    with pytest.raises(ValidationError):
        HoldRequest(schedule_id="sched-1", seat_ids=[])

    with pytest.raises(ValidationError):
        HoldRequest(schedule_id="sched-1", seat_ids=[f"s{i}" for i in range(11)])


def test_paginate_computes_metadata_accurately():
    result = paginate(items=["a", "b"], total=25, page=2, page_size=10)
    assert result["pagination"]["total_pages"] == 3
    assert result["pagination"]["has_next"] is True
    assert result["pagination"]["has_previous"] is True
