// ═══════════════════════════════════════════════════════════════════
// VENU — Venue / 3D Store (Zustand)
// ═══════════════════════════════════════════════════════════════════

import { create } from "zustand";
import type { Seat, SeatCategory } from "@/types";

type CameraMode = "OVERVIEW" | "POV";

interface VenueState {
  // Camera
  cameraMode: CameraMode;
  setCameraMode: (mode: CameraMode) => void;

  // Seat selection
  selectedSeat: Seat | null;
  selectedSeats: Seat[];
  hoveredSeatId: string | null;

  selectSeat: (seat: Seat) => void;
  addSeat: (seat: Seat) => void;
  removeSeat: (seatId: string) => void;
  clearSeats: () => void;
  setHoveredSeatId: (id: string | null) => void;

  // Computed
  totalPrice: () => number;
  seatCount: () => number;
}

export const useVenueStore = create<VenueState>()((set, get) => ({
  cameraMode: "OVERVIEW",
  setCameraMode: (mode) => set({ cameraMode: mode }),

  selectedSeat: null,
  selectedSeats: [],
  hoveredSeatId: null,

  selectSeat: (seat) => set({ selectedSeat: seat }),

  addSeat: (seat) => {
    const { selectedSeats } = get();
    if (selectedSeats.length >= 10) return; // MAX_SEATS_PER_BOOKING
    if (selectedSeats.find((s) => s.id === seat.id)) return;
    set({ selectedSeats: [...selectedSeats, seat] });
  },

  removeSeat: (seatId) => {
    const { selectedSeats, selectedSeat } = get();
    set({
      selectedSeats: selectedSeats.filter((s) => s.id !== seatId),
      selectedSeat: selectedSeat?.id === seatId ? null : selectedSeat,
    });
  },

  clearSeats: () => set({ selectedSeats: [], selectedSeat: null }),

  setHoveredSeatId: (id) => set({ hoveredSeatId: id }),

  totalPrice: () => get().selectedSeats.reduce((sum, s) => sum + s.price, 0),
  seatCount: () => get().selectedSeats.length,
}));
