"""WebSocket endpoints for real-time schedule seat synchronization."""

from __future__ import annotations

import json
from datetime import datetime, timezone

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.api.v1.schedules import _resolve_schedule
from app.core.validators import is_valid_uuid
from app.database import get_async_session
from app.realtime.manager import seat_ws_manager

router = APIRouter()


async def _resolve_canonical_schedule_id(websocket: WebSocket, raw_schedule_id: str) -> str:
    """Resolve non-UUID schedule aliases once at handshake without holding a DB session open."""
    if is_valid_uuid(raw_schedule_id):
        return raw_schedule_id

    app = websocket.app
    session_dep = app.dependency_overrides.get(get_async_session, get_async_session)
    gen = session_dep()
    db = await gen.__anext__()
    try:
        resolved = await _resolve_schedule(db, raw_schedule_id)
        return resolved.id if resolved else raw_schedule_id
    finally:
        await gen.aclose()


@router.websocket("/schedules/{schedule_id}")
async def schedule_seat_updates_ws(websocket: WebSocket, schedule_id: str):
    """Subscribe to live post-commit seat updates (`SEAT_HELD`, `SEAT_RELEASED`, `SEAT_SOLD`)."""
    canonical_id = await _resolve_canonical_schedule_id(websocket, schedule_id)
    await seat_ws_manager.connect(canonical_id, websocket)

    try:
        await websocket.send_json(
            {
                "event": "CONNECTED",
                "schedule_id": canonical_id,
                "timestamp": datetime.now(timezone.utc).isoformat(),
            }
        )
        while True:
            raw_msg = await websocket.receive_text()
            if raw_msg.strip().lower() == "ping":
                await websocket.send_json(
                    {"event": "PONG", "timestamp": datetime.now(timezone.utc).isoformat()}
                )
            else:
                try:
                    parsed = json.loads(raw_msg)
                    if isinstance(parsed, dict) and parsed.get("type") == "PING":
                        await websocket.send_json(
                            {"event": "PONG", "timestamp": datetime.now(timezone.utc).isoformat()}
                        )
                except Exception:
                    pass
    except WebSocketDisconnect:
        await seat_ws_manager.disconnect(canonical_id, websocket)
    except Exception:
        await seat_ws_manager.disconnect(canonical_id, websocket)
