// ═══════════════════════════════════════════════════════════════════
// VENU — Booking Store (Zustand)
// ═══════════════════════════════════════════════════════════════════

import { create } from "zustand";
import type { Booking, Seat } from "@/types";
import api from "@/lib/api";
import { CONVENIENCE_FEE_PERCENT, GST_PERCENT } from "@/lib/constants";

interface BookingState {
  currentBooking: Booking | null;
  holdExpiresAt: string | null;
  isProcessing: boolean;
  paymentMethod: "upi" | "card" | "netbanking" | "wallet" | null;
  promoCode: string;
  promoDiscount: number;

  // Actions
  setPaymentMethod: (method: BookingState["paymentMethod"]) => void;
  setPromoCode: (code: string) => void;
  applyPromo: (code: string) => Promise<void>;

  createHold: (scheduleId: string, seatIds: string[]) => Promise<string>;
  confirmBooking: (bookingId: string) => Promise<void>;
  fetchBooking: (bookingId: string) => Promise<void>;

  // Price calculation (client-side display — backend is authority)
  calculateBreakdown: (seats: Seat[]) => {
    subtotal: number;
    convenienceFee: number;
    gst: number;
    total: number;
  };

  reset: () => void;
}

export const useBookingStore = create<BookingState>()((set, get) => ({
  currentBooking: null,
  holdExpiresAt: null,
  isProcessing: false,
  paymentMethod: null,
  promoCode: "",
  promoDiscount: 0,

  setPaymentMethod: (method) => set({ paymentMethod: method }),
  setPromoCode: (code) => set({ promoCode: code }),

  applyPromo: async (code: string) => {
    // Placeholder — will validate against backend
    if (code.toUpperCase() === "VENU10") {
      set({ promoDiscount: 10, promoCode: code });
    } else {
      set({ promoDiscount: 0 });
      throw new Error("Invalid promo code");
    }
  },

  createHold: async (scheduleId, seatIds) => {
    set({ isProcessing: true });
    try {
      const res = await api.post<{ booking_id: string; expires_at: string }>(
        "/bookings/hold",
        { schedule_id: scheduleId, seat_ids: seatIds },
      );
      if (res.data) {
        set({ holdExpiresAt: res.data.expires_at });
        return res.data.booking_id;
      }
      throw new Error("Failed to hold seats");
    } finally {
      set({ isProcessing: false });
    }
  },

  confirmBooking: async (bookingId) => {
    set({ isProcessing: true });
    try {
      const res = await api.post<Booking>(`/bookings/${bookingId}/confirm`);
      if (res.data) {
        set({ currentBooking: res.data });
      }
    } finally {
      set({ isProcessing: false });
    }
  },

  fetchBooking: async (bookingId) => {
    const res = await api.get<Booking>(`/bookings/${bookingId}`);
    if (res.data) {
      set({ currentBooking: res.data });
    }
  },

  calculateBreakdown: (seats) => {
    const { promoDiscount } = get();
    const subtotal = seats.reduce((sum, s) => sum + s.price, 0);
    const discounted = subtotal * (1 - promoDiscount / 100);
    const convenienceFee = Math.round(discounted * (CONVENIENCE_FEE_PERCENT / 100));
    const gst = Math.round((discounted + convenienceFee) * (GST_PERCENT / 100));
    const total = Math.round(discounted + convenienceFee + gst);
    return { subtotal, convenienceFee, gst, total };
  },

  reset: () =>
    set({
      currentBooking: null,
      holdExpiresAt: null,
      isProcessing: false,
      paymentMethod: null,
      promoCode: "",
      promoDiscount: 0,
    }),
}));
