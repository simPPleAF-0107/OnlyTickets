"""Common FastAPI dependencies (auth, DB session, pagination)."""

from __future__ import annotations

from typing import Annotated

from fastapi import Depends, Header
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.core.security import decode_access_token
from app.database import get_async_session
from app.exceptions import UnauthorizedException


# ── DB Session ──────────────────────────────────────────────────────
DBSession = Annotated[AsyncSession, Depends(get_async_session)]


# ── Authenticated user ID ──────────────────────────────────────────
async def _extract_user_id(
    authorization: Annotated[str | None, Header()] = None,
) -> str:
    """Extract and validate the JWT from the Authorization header."""
    if not authorization or not authorization.startswith("Bearer "):
        raise UnauthorizedException("Missing or invalid Authorization header")

    token = authorization.removeprefix("Bearer ").strip()
    payload = decode_access_token(token)
    if payload is None:
        raise UnauthorizedException("Invalid or expired token")

    user_id: str | None = payload.get("sub")
    if not user_id:
        raise UnauthorizedException("Token missing subject claim")
    return user_id


CurrentUserID = Annotated[str, Depends(_extract_user_id)]


# ── Authenticated user (full model) ────────────────────────────────
async def get_current_user(
    user_id: str = Depends(_extract_user_id),
    db: AsyncSession = Depends(get_async_session),
):
    """Return the User ORM model for the authenticated user."""
    from app.modules.auth.models import User

    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise UnauthorizedException("User not found")
    if user.status != "ACTIVE":
        raise UnauthorizedException("Account is not active")
    return user


# ── Optional user ID (for endpoints accessible with or without auth)
async def _optional_user_id(
    authorization: Annotated[str | None, Header()] = None,
) -> str | None:
    """Return user ID if a valid JWT is present, else None."""
    if not authorization or not authorization.startswith("Bearer "):
        return None
    token = authorization.removeprefix("Bearer ").strip()
    payload = decode_access_token(token)
    if payload is None:
        return None
    return payload.get("sub")


OptionalUserID = Annotated[str | None, Depends(_optional_user_id)]


# ── Request ID ──────────────────────────────────────────────────────
from fastapi import Request  # noqa: E402


def get_request_id(request: Request) -> str | None:
    return getattr(request.state, "request_id", None)


RequestID = Annotated[str | None, Depends(get_request_id)]
