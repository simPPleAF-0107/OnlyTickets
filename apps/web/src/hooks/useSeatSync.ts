"use client";

import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { SeatInventoryStatus, SeatMapDTO } from "@venu/shared-types";

export type SeatSyncEventName = "SEAT_HELD" | "SEAT_RELEASED" | "SEAT_SOLD";

export interface SeatSyncMessage {
  event: SeatSyncEventName | "CONNECTED" | "PONG";
  event_id?: string;
  schedule_id?: string;
  seat_ids?: string[];
  timestamp?: string;
}

export type SyncConnectionState = "offline" | "connecting" | "live" | "reconnecting";

function buildSeatWsUrl(scheduleId: string): string {
  const explicitWs = process.env.NEXT_PUBLIC_WS_URL;
  if (explicitWs) {
    const clean = explicitWs.replace(/\/+$/, "");
    return `${clean}/ws/schedules/${encodeURIComponent(scheduleId)}`;
  }

  const apiBase =
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";
  const wsBase = apiBase
    .replace(/^https:\/\//i, "wss://")
    .replace(/^http:\/\//i, "ws://")
    .replace(/\/+$/, "");
  return `${wsBase}/ws/schedules/${encodeURIComponent(scheduleId)}`;
}

const EVENT_TO_STATUS: Record<SeatSyncEventName, SeatInventoryStatus> = {
  SEAT_HELD: "HELD",
  SEAT_SOLD: "SOLD",
  SEAT_RELEASED: "AVAILABLE",
};

function applySeatPatch(
  prev: SeatMapDTO | null | undefined,
  seatIds: Set<string>,
  nextStatus: SeatInventoryStatus,
): SeatMapDTO | null | undefined {
  if (!prev) return prev;

  let changed = false;
  const availableBySection = new Map<string, number>();

  const nextSeats = prev.seats.map((seat) => {
    const updatedStatus = seatIds.has(seat.id) ? nextStatus : seat.status;
    if (seatIds.has(seat.id) && seat.status !== nextStatus) {
      changed = true;
    }
    if (updatedStatus === "AVAILABLE") {
      availableBySection.set(
        seat.section_id,
        (availableBySection.get(seat.section_id) ?? 0) + 1,
      );
    }
    return updatedStatus === seat.status ? seat : { ...seat, status: updatedStatus };
  });

  if (!changed) return prev;

  const nextSections = prev.sections.map((sec) => ({
    ...sec,
    available_count: availableBySection.get(sec.id) ?? 0,
  }));

  return {
    ...prev,
    seats: nextSeats,
    sections: nextSections,
    available_seats: nextSeats.filter((s) => s.status === "AVAILABLE").length,
  };
}

/**
 * Subscribe to WebSocket seat state updates for a schedule, patch TanStack Query
 * seat-map cache in place, deduplicate event IDs, and refetch on reconnect.
 */
export function useSeatSync({
  routeScheduleId,
  canonicalScheduleId,
  enabled,
  onSeatsChanged,
}: {
  routeScheduleId: string;
  canonicalScheduleId: string | undefined;
  enabled: boolean;
  onSeatsChanged?: (event: SeatSyncEventName, seatIds: string[]) => void;
}) {
  const queryClient = useQueryClient();
  const [connectionState, setConnectionState] = useState<SyncConnectionState>("offline");
  const seenEventIdsRef = useRef<Set<string>>(new Set());
  const onSeatsChangedRef = useRef(onSeatsChanged);
  onSeatsChangedRef.current = onSeatsChanged;

  useEffect(() => {
    if (!enabled || !canonicalScheduleId) {
      setConnectionState("offline");
      return;
    }

    let disposed = false;
    let ws: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let pingTimer: ReturnType<typeof setInterval> | null = null;
    let backoffMs = 1000;
    let hadConnectedOnce = false;

    const connect = () => {
      if (disposed) return;
      setConnectionState(hadConnectedOnce ? "reconnecting" : "connecting");

      try {
        ws = new WebSocket(buildSeatWsUrl(canonicalScheduleId));
      } catch {
        setConnectionState("reconnecting");
        reconnectTimer = setTimeout(connect, backoffMs);
        backoffMs = Math.min(15000, backoffMs * 2);
        return;
      }

      ws.onopen = () => {
        if (disposed) return;
        const isReconnect = hadConnectedOnce;
        hadConnectedOnce = true;
        backoffMs = 1000;
        setConnectionState("live");

        if (isReconnect) {
          queryClient.invalidateQueries({
            queryKey: ["schedules", "seat-map", routeScheduleId],
          });
          if (canonicalScheduleId !== routeScheduleId) {
            queryClient.invalidateQueries({
              queryKey: ["schedules", "seat-map", canonicalScheduleId],
            });
          }
        }

        if (pingTimer) clearInterval(pingTimer);
        pingTimer = setInterval(() => {
          if (ws && ws.readyState === WebSocket.OPEN) {
            ws.send("ping");
          }
        }, 25000);
      };

      ws.onmessage = (rawEvent) => {
        if (disposed) return;
        let msg: SeatSyncMessage;
        try {
          msg = JSON.parse(rawEvent.data) as SeatSyncMessage;
        } catch {
          return;
        }

        if (
          msg.event !== "SEAT_HELD" &&
          msg.event !== "SEAT_SOLD" &&
          msg.event !== "SEAT_RELEASED"
        ) {
          return;
        }

        if (msg.event_id) {
          if (seenEventIdsRef.current.has(msg.event_id)) return;
          seenEventIdsRef.current.add(msg.event_id);
          if (seenEventIdsRef.current.size > 250) {
            const firstKey = seenEventIdsRef.current.values().next().value;
            if (firstKey) seenEventIdsRef.current.delete(firstKey);
          }
        }

        const seatIds = msg.seat_ids ?? [];
        if (seatIds.length === 0) return;

        const targetStatus = EVENT_TO_STATUS[msg.event];
        const seatIdSet = new Set(seatIds);

        queryClient.setQueryData<SeatMapDTO | null>(
          ["schedules", "seat-map", routeScheduleId],
          (prev) => applySeatPatch(prev, seatIdSet, targetStatus),
        );
        if (canonicalScheduleId !== routeScheduleId) {
          queryClient.setQueryData<SeatMapDTO | null>(
            ["schedules", "seat-map", canonicalScheduleId],
            (prev) => applySeatPatch(prev, seatIdSet, targetStatus),
          );
        }

        onSeatsChangedRef.current?.(msg.event, seatIds);
      };

      ws.onclose = () => {
        if (pingTimer) {
          clearInterval(pingTimer);
          pingTimer = null;
        }
        if (disposed) return;
        setConnectionState("reconnecting");
        reconnectTimer = setTimeout(connect, backoffMs);
        backoffMs = Math.min(15000, backoffMs * 2);
      };

      ws.onerror = () => {
        ws?.close();
      };
    };

    connect();

    return () => {
      disposed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (pingTimer) clearInterval(pingTimer);
      if (ws) {
        ws.onopen = null;
        ws.onmessage = null;
        ws.onclose = null;
        ws.onerror = null;
        ws.close();
      }
      setConnectionState("offline");
    };
  }, [enabled, canonicalScheduleId, routeScheduleId, queryClient]);

  return { connectionState };
}
