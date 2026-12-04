"""Unit tests for password hashing, JWT creation/decoding, and OTP verification."""

from __future__ import annotations

from datetime import timedelta

from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_access_token,
    generate_otp,
    generate_session_token,
    hash_otp,
    hash_password,
    hash_session_token,
    verify_otp,
    verify_password,
)


def test_argon2_password_hash_and_verify():
    hashed = hash_password("VenuPass123")
    assert hashed != "VenuPass123"
    assert hashed.startswith("$argon2id$")
    assert verify_password("VenuPass123", hashed) is True
    assert verify_password("WrongPass123", hashed) is False


def test_jwt_access_and_refresh_tokens():
    access = create_access_token("user-123", extra_claims={"role": "customer"})
    decoded = decode_access_token(access)
    assert decoded is not None
    assert decoded["sub"] == "user-123"
    assert decoded["type"] == "access"
    assert decoded["role"] == "customer"

    refresh = create_refresh_token("user-123")
    decoded_refresh = decode_access_token(refresh)
    assert decoded_refresh is not None
    assert decoded_refresh["type"] == "refresh"


def test_expired_or_tampered_jwt_rejected():
    expired = create_access_token("user-123", expires_delta=timedelta(seconds=-10))
    assert decode_access_token(expired) is None
    assert decode_access_token("invalid.token.payload") is None


def test_otp_generation_and_salted_verification():
    otp = generate_otp(6)
    assert len(otp) == 6
    assert otp.isdigit()

    hashed = hash_otp(otp)
    assert verify_otp(otp, hashed) is True
    assert verify_otp("000000" if otp != "000000" else "999999", hashed) is False


def test_session_token_hashing_deterministic():
    token = generate_session_token()
    assert len(token) >= 32
    assert hash_session_token(token) == hash_session_token(token)
