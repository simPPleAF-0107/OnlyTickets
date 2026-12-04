"""V1 API router aggregator."""

from fastapi import APIRouter

from app.api.v1 import (
    admin,
    auth,
    bookings,
    categories,
    cities,
    events,
    favorites,
    payments,
    schedules,
    tickets,
    venues,
    ws,
)

router = APIRouter(prefix="/api/v1")

router.include_router(auth.router, prefix="/auth", tags=["Authentication"])
router.include_router(cities.router, prefix="/cities", tags=["Cities"])
router.include_router(categories.router, prefix="/categories", tags=["Categories"])
router.include_router(events.router, prefix="/events", tags=["Events"])
router.include_router(venues.router, prefix="/venues", tags=["Venues"])
router.include_router(schedules.router, prefix="/schedules", tags=["Schedules"])
router.include_router(bookings.router, prefix="/bookings", tags=["Bookings"])
router.include_router(payments.router, prefix="/payments", tags=["Payments"])
router.include_router(favorites.router, prefix="/favorites", tags=["Favorites"])
router.include_router(tickets.router, prefix="/tickets", tags=["Tickets"])
router.include_router(admin.router, prefix="/admin", tags=["Admin"])
router.include_router(ws.router, prefix="/ws", tags=["Realtime"])
