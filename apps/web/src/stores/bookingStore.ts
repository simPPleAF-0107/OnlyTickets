// ═══════════════════════════════════════════════════════════════════
// OnlyTickets (VENU) — Booking Store (Zustand)
// ═══════════════════════════════════════════════════════════════════

import { create } from "zustand";
import type { BookingSummaryDTO } from "@venu/shared-types";
import type { Seat } from "@/types";
import { venuApi } from "@/lib/api";
import { CONVENIENCE_FEE_PERCENT, GST_PERCENT } from "@/lib/constants";

interface BookingState {
  currentBooking: BookingSummaryDTO | null;
  holdExpiresAt: string | null;
  isProcessing: boolean;
  paymentMethod: "upi" | "card" | "netbanking" | "wallet" | null;
  promoCode: string;
  promoDiscount: number;

  setPaymentMethod: (method: BookingState["paymentMethod"]) => void;
  setPromoCode: (code: string) => void;

  createHold: (scheduleId: string, seatIds: string[]) => Promise<string>;
  applyPromo: (bookingId: string, code: string) => Promise<BookingSummaryDTO>;
  fetchBooking: (bookingId: string) => Promise<BookingSummaryDTO | null>;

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

  createHold: async (scheduleId, seatIds) => {
    set({ isProcessing: true });
    try {
      const res = await venuApi.bookings.hold({
        schedule_id: scheduleId,
        seat_ids: seatIds,
      });
      if (res.data) {
        set({ holdExpiresAt: res.data.hold_expires_at });
        return res.data.booking_id;
      }
      throw new Error("Failed to hold seats");
    } finally {
      set({ isProcessing: false });
    }
  },

  applyPromo: async (bookingId, code) => {
    const res = await venuApi.bookings.applyPromo(bookingId, code);
    if (!res.data) throw new Error("Failed to apply promo code");
    set({ currentBooking: res.data, promoCode: code.toUpperCase() });
    return res.data;
  },

  fetchBooking: async (bookingId) => {
    const res = await venuApi.bookings.get(bookingId);
    if (res.data) {
      set({ currentBooking: res.data, holdExpiresAt: res.data.expires_at });
      return res.data;
    }
    return null;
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
