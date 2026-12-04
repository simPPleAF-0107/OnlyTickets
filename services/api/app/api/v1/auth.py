"""Authentication and user preference API routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.validators import is_valid_uuid
from app.database import get_async_session
from app.dependencies import get_current_user
from app.modules.auth.models import User, UserPreference
from app.modules.auth.schemas import (
    LoginRequest,
    OTPSendRequest,
    OTPSendResponse,
    OTPVerifyRequest,
    RegisterRequest,
    TokenResponse,
    UserResponse,
)
from app.modules.auth.service import AuthService
from app.modules.locations.models import City

router = APIRouter()


class CityPreferenceRequest(BaseModel):
    city: str


@router.post("/register", status_code=status.HTTP_201_CREATED)
async def register(body: RegisterRequest, db: AsyncSession = Depends(get_async_session)):
    """Register a new user account and issue initial session tokens."""
    service = AuthService(db)
    try:
        user = await service.register(
            full_name=body.full_name,
            email=body.email,
            phone_number=body.phone_number,
            password=body.password,
        )
        access, refresh = service.issue_tokens(user)
        user_payload = UserResponse.model_validate(user).model_dump()
        user_payload["tokens"] = TokenResponse(
            access_token=access,
            refresh_token=refresh,
            expires_in=1800,
        ).model_dump()
        return {
            "success": True,
            "data": user_payload,
            "message": "Account created. Please verify your phone number.",
        }
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(e))


@router.post("/login")
async def login(body: LoginRequest, db: AsyncSession = Depends(get_async_session)):
    """Login with email and password."""
    service = AuthService(db)
    try:
        user, access, refresh = await service.login(body.email, body.password)
        return {
            "success": True,
            "data": {
                "user": UserResponse.model_validate(user),
                "tokens": TokenResponse(
                    access_token=access,
                    refresh_token=refresh,
                    expires_in=1800,
                ),
            },
        }
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=str(e))


@router.post("/otp/send")
async def send_otp(body: OTPSendRequest, db: AsyncSession = Depends(get_async_session)):
    """Send OTP to phone number."""
    service = AuthService(db)
    otp_record = await service.send_otp(body.phone_number, body.purpose)
    return {
        "success": True,
        "data": OTPSendResponse(
            verification_id=otp_record.id,
            expires_in=300,
        ),
    }


@router.post("/otp/verify")
async def verify_otp(body: OTPVerifyRequest, db: AsyncSession = Depends(get_async_session)):
    """Verify phone OTP and return refreshed user & tokens when matched."""
    service = AuthService(db)
    try:
        user = await service.verify_otp_code(body.verification_id, body.otp)
        data: dict = {"verified": True}
        if user:
            access, refresh = service.issue_tokens(user)
            data["user"] = UserResponse.model_validate(user)
            data["tokens"] = TokenResponse(
                access_token=access,
                refresh_token=refresh,
                expires_in=1800,
            )
        return {
            "success": True,
            "data": data,
            "message": "Phone verified successfully",
        }
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/me")
async def get_current_user_info(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_session),
):
    """Get current authenticated user and selected city preference."""
    pref_res = await db.execute(
        select(UserPreference).where(UserPreference.user_id == user.id)
    )
    pref = pref_res.scalar_one_or_none()
    selected_city = None
    if pref and pref.selected_city_id:
        city_res = await db.execute(select(City).where(City.id == pref.selected_city_id))
        city = city_res.scalar_one_or_none()
        if city:
            selected_city = {"id": city.id, "name": city.name, "slug": city.slug}

    payload = UserResponse.model_validate(user).model_dump()
    payload["selected_city"] = selected_city
    return {"success": True, "data": payload}


@router.put("/me/city")
async def update_user_city(
    body: CityPreferenceRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_session),
):
    """Persist the user's preferred city by city ID or slug."""
    val = body.city.strip()
    if is_valid_uuid(val):
        cond = or_(City.id == val, City.slug == val.lower())
    else:
        cond = or_(City.slug == val.lower(), City.name.ilike(val))
    city_res = await db.execute(select(City).where(cond))
    city = city_res.scalar_one_or_none()
    if not city:
        raise HTTPException(status_code=404, detail="City not found")

    pref_res = await db.execute(
        select(UserPreference).where(UserPreference.user_id == user.id)
    )
    pref = pref_res.scalar_one_or_none()
    if not pref:
        from uuid import uuid4

        pref = UserPreference(
            id=str(uuid4()), user_id=user.id, selected_city_id=city.id
        )
        db.add(pref)
    else:
        pref.selected_city_id = city.id

    await db.flush()
    return {
        "success": True,
        "data": {"id": city.id, "name": city.name, "slug": city.slug},
    }


@router.post("/logout")
async def logout():
    """Logout current session."""
    return {"success": True, "message": "Logged out successfully"}
