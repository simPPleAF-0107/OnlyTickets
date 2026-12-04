"""VENU API — FastAPI application factory."""

from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.config import settings
from app.api.v1.router import router as v1_router
from app.exceptions import register_exception_handlers
from app.middleware import register_middleware


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application startup and shutdown."""
    print(f"🚀 VENU API starting ({settings.ENVIRONMENT.value})")
    yield
    print("👋 VENU API shutting down")


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="VENU — See it. Feel it. Book it. Immersive 3D event booking platform.",
    docs_url="/docs" if settings.ENVIRONMENT.value != "production" else None,
    redoc_url="/redoc" if settings.ENVIRONMENT.value != "production" else None,
    lifespan=lifespan,
)

# ── Middleware ──────────────────────────────────────────────────────
register_middleware(app)

# ── Exception handlers ─────────────────────────────────────────────
register_exception_handlers(app)

# ── Routes ──────────────────────────────────────────────────────────
app.include_router(v1_router)


@app.get("/health", tags=["Health"])
async def health_check():
    return {
        "success": True,
        "data": {
            "status": "healthy",
            "service": settings.APP_NAME,
            "version": settings.APP_VERSION,
        },
    }
