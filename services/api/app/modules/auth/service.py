"""Auth service: registration, login, OTP, Google OAuth."""

from __future__ import annotations

import secrets
from datetime import datetime, timedelta, timezone
from uuid import uuid4

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.core.security import (
    create_access_token,
    create_refresh_token,
    generate_otp,
    hash_otp,
    hash_password,
    verify_otp,
    verify_password,
)
from app.modules.auth.models import OTPVerification, User, UserPreference
from app.modules.notifications.service import NotificationService


class AuthService:
    """Handles all authentication business logic."""

    def __init__(self, db: AsyncSession):
        self.db = db
        self.notifications = NotificationService()

    async def register(
        self,
        full_name: str,
        email: str,
        phone_number: str,
        password: str,
    ) -> User:
        """Create a new user account."""
        # Check duplicates
        existing = await self.db.execute(
            select(User).where(
                (User.email == email.lower()) | (User.phone_number == phone_number)
            )
        )
        if existing.scalar_one_or_none():
            raise ValueError("Account with this email or phone already exists")

        user = User(
            id=str(uuid4()),
            full_name=full_name,
            email=email.lower(),
            phone_number=phone_number,
            password_hash=hash_password(password),
            status="ACTIVE",
        )
        self.db.add(user)
        # Also create default preferences
        pref = UserPreference(id=str(uuid4()), user_id=user.id)
        self.db.add(pref)
        await self.db.flush()
        return user

    async def login(self, email: str, password: str) -> tuple[User, str, str]:
        """Authenticate with email/password, return user + tokens."""
        result = await self.db.execute(
            select(User).where(User.email == email.lower(), User.status == "ACTIVE")
        )
        user = result.scalar_one_or_none()
        if not user or not user.password_hash:
            raise ValueError("Invalid email or password")
        if not verify_password(password, user.password_hash):
            raise ValueError("Invalid email or password")

        access = create_access_token(user.id)
        refresh = create_refresh_token(user.id)
        return user, access, refresh

    async def send_otp(self, phone_number: str, purpose: str) -> OTPVerification:
        """Generate and 'send' an OTP (logs to console in dev)."""
        otp = generate_otp()
        otp_record = OTPVerification(
            id=str(uuid4()),
            phone_number=phone_number,
            otp_hash=hash_otp(otp),
            purpose=purpose,
            expires_at=datetime.now(timezone.utc)
            + timedelta(seconds=settings.OTP_EXPIRE_SECONDS),
            attempt_count=0,
        )
        self.db.add(otp_record)
        await self.db.flush()

        # Dispatch OTP through notification service (console in dev)
        await self.notifications.send_otp_sms(phone_number, otp, purpose)

        return otp_record

    async def verify_otp_code(self, verification_id: str, otp: str) -> User | None:
        """Verify an OTP, mark phone as verified, and return the matching User if registered."""
        result = await self.db.execute(
            select(OTPVerification).where(OTPVerification.id == verification_id)
        )
        record = result.scalar_one_or_none()
        if not record:
            raise ValueError("Invalid verification ID")

        if record.verified_at:
            raise ValueError("OTP already verified")

        if record.expires_at < datetime.now(timezone.utc):
            raise ValueError("OTP has expired")

        if record.attempt_count >= settings.OTP_MAX_ATTEMPTS:
            raise ValueError("Maximum attempts exceeded")

        record.attempt_count += 1

        if not verify_otp(otp, record.otp_hash):
            await self.db.flush()
            raise ValueError("Invalid OTP")

        record.verified_at = datetime.now(timezone.utc)

        user_result = await self.db.execute(
            select(User).where(User.phone_number == record.phone_number)
        )
        user = user_result.scalar_one_or_none()
        if user:
            user.phone_verified_at = datetime.now(timezone.utc)

        await self.db.flush()
        return user

    def issue_tokens(self, user: User) -> tuple[str, str]:
        """Issue fresh access and refresh JWTs for *user*."""
        return create_access_token(user.id), create_refresh_token(user.id)

    async def get_user_by_id(self, user_id: str) -> User | None:
        result = await self.db.execute(select(User).where(User.id == user_id))
        return result.scalar_one_or_none()
