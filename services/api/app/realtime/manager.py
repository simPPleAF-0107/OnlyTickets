"""Schedule-scoped WebSocket connection manager and broadcaster interface."""

from __future__ import annotations

import asyncio
import logging
from collections import defaultdict
from datetime import datetime, timezone
from typing import Literal, Protocol
from uuid import uuid4

from fastapi import WebSocket

logger = logging.getLogger("venu.realtime.seat_sync")

SeatEventType = Literal["SEAT_HELD", "SEAT_RELEASED", "SEAT_SOLD"]


class SeatEventBroadcaster(Protocol):
    """Pluggable pub/sub interface (in-memory asyncio by default; Redis Pub/Sub drop-in point)."""

    async def broadcast_seat_event(
        self,
        *,
        schedule_id: str,
        event_type: SeatEventType,
        seat_ids: list[str],
    ) -> int:
        ...


class InMemorySeatSyncManager:
    """Thread-safe / asyncio-safe room broadcaster keyed by schedule_id."""

    def __init__(self) -> None:
        self._rooms: dict[str, set[WebSocket]] = defaultdict(set)
        self._lock = asyncio.Lock()

    async def connect(self, schedule_id: str, websocket: WebSocket) -> None:
        await websocket.accept()
        async with self._lock:
            self._rooms[schedule_id].add(websocket)
        logger.debug("WS connected to schedule=%s (clients=%d)", schedule_id, len(self._rooms[schedule_id]))

    async def disconnect(self, schedule_id: str, websocket: WebSocket) -> None:
        async with self._lock:
            peers = self._rooms.get(schedule_id)
            if peers is not None:
                peers.discard(websocket)
                if not peers:
                    self._rooms.pop(schedule_id, None)

    async def active_client_count(self, schedule_id: str) -> int:
        async with self._lock:
            return len(self._rooms.get(schedule_id, ()))

    async def broadcast_seat_event(
        self,
        *,
        schedule_id: str,
        event_type: SeatEventType,
        seat_ids: list[str],
    ) -> int:
        """Broadcast a committed seat state transition to all live subscribers on *schedule_id*."""
        cleaned_ids = sorted(set(seat_ids))
        if not cleaned_ids:
            return 0

        async with self._lock:
            peers = list(self._rooms.get(schedule_id, ()))

        if not peers:
            return 0

        payload = {
            "event": event_type,
            "event_id": str(uuid4()),
            "schedule_id": schedule_id,
            "seat_ids": cleaned_ids,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }

        delivered = 0
        stale: list[WebSocket] = []
        for ws in peers:
            try:
                await ws.send_json(payload)
                delivered += 1
            except Exception:
                stale.append(ws)

        if stale:
            async with self._lock:
                room = self._rooms.get(schedule_id)
                if room is not None:
                    for ws in stale:
                        room.discard(ws)
                    if not room:
                        self._rooms.pop(schedule_id, None)

        return delivered


seat_ws_manager = InMemorySeatSyncManager()
