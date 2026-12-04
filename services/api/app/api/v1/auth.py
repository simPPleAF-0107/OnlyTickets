"""Authentication API routes."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_async_session
from app.dependencies import get_current_user
from app.modules.auth.models import User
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

router = APIRouter()


@router.post("/register", status_code=status.HTTP_201_CREATED)
async def register(body: RegisterRequest, db: AsyncSession = Depends(get_async_session)):
    """Register a new user account."""
    service = AuthService(db)
    try:
        user = await service.register(
            full_name=body.full_name,
            email=body.email,
            phone_number=body.phone_number,
            password=body.password,
        )
        return {
            "success": True,
            "data": UserResponse.model_validate(user),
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
    """Verify phone OTP."""
    service = AuthService(db)
    try:
        await service.verify_otp_code(body.verification_id, body.otp)
        return {"success": True, "message": "Phone verified successfully"}
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/me")
async def get_current_user_info(user: User = Depends(get_current_user)):
    """Get current authenticated user."""
    return {
        "success": True,
        "data": UserResponse.model_validate(user),
    }


@router.post("/logout")
async def logout():
    """Logout current session."""
    return {"success": True, "message": "Logged out successfully"}
