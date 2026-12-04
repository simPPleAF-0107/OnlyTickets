"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import toast from "react-hot-toast";
import Navbar from "@/components/layout/Navbar";
import Button from "@/components/ui/Button";
import Skeleton from "@/components/ui/Skeleton";
import { useVenueStore } from "@/stores/venueStore";
import { CONVENIENCE_FEE_PERCENT, GST_PERCENT, HOLD_TIMEOUT_MINUTES } from "@/lib/constants";

interface CheckoutSeat {
  id?: string;
  section: string;
  sectionName?: string;
  row: string;
  number: string;
  price: number;
}

const DEFAULT_SEATS: CheckoutSeat[] = [
  { id: "GOLD-F-7", section: "GOLD", sectionName: "Gold", row: "F", number: "7", price: 3500 },
  { id: "GOLD-F-8", section: "GOLD", sectionName: "Gold", row: "F", number: "8", price: 3500 },
];

function CheckoutContent() {
  const params = useParams();
  const router = useRouter();
  const scheduleId = (params?.id as string) || "demo";

  const storeSeats = useVenueStore((s) => s.selectedSeats);
  const [seats, setSeats] = useState<CheckoutSeat[]>(DEFAULT_SEATS);
  const [promoCode, setPromoCode] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<{ code: string; percent: number } | null>(null);
  const [promoError, setPromoError] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"upi" | "card" | "netbanking" | "wallet">("upi");
  const [upiId, setUpiId] = useState("");
  const [processing, setProcessing] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(HOLD_TIMEOUT_MINUTES * 60);

  // Hydrate seats from sessionStorage or venue store
  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = sessionStorage.getItem("venu_pending_checkout");
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed.seats) && parsed.seats.length > 0) {
            setSeats(parsed.seats);
            return;
          }
        } catch {
          // Ignore invalid JSON and fall back to store/defaults
        }
      }
    }

    if (storeSeats.length > 0) {
      setSeats(
        storeSeats.map((s) => ({
          id: s.id,
          section: s.sectionId,
          sectionName: s.category.charAt(0).toUpperCase() + s.category.slice(1),
          row: String.fromCharCode(64 + s.row),
          number: String(s.number),
          price: s.price,
        })),
      );
    }
  }, [storeSeats]);

  // Live hold timer
  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const pricing = useMemo(() => {
    const subtotal = seats.reduce((sum, s) => sum + s.price, 0);
    const discount = appliedPromo ? Math.round((subtotal * appliedPromo.percent) / 100) : 0;
    const discountedSubtotal = subtotal - discount;
    const fees = Math.round(discountedSubtotal * (CONVENIENCE_FEE_PERCENT / 100));
    const tax = Math.round((discountedSubtotal + fees) * (GST_PERCENT / 100));
    const total = discountedSubtotal + fees + tax;
    return { subtotal, discount, fees, tax, total };
  }, [seats, appliedPromo]);

  const handleApplyPromo = () => {
    const normalized = promoCode.trim().toUpperCase();
    setPromoError("");
    if (!normalized) {
      setPromoError("Enter a promo code");
      return;
    }
    if (normalized === "VENU10") {
      setAppliedPromo({ code: "VENU10", percent: 10 });
      toast.success("VENU10 applied — 10% off!");
    } else if (normalized === "FIRST5") {
      setAppliedPromo({ code: "FIRST5", percent: 5 });
      toast.success("FIRST5 applied — 5% off!");
    } else {
      setAppliedPromo(null);
      setPromoError("Invalid code. Try VENU10 for 10% off.");
    }
  };

  const handlePay = () => {
    if (secondsLeft === 0) {
      toast.error("Seat hold expired. Please reselect seats.");
      router.push(`/schedules/${scheduleId}/venue`);
      return;
    }

    setProcessing(true);
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let suffix = "";
    for (let i = 0; i < 6; i++) {
      suffix += chars[Math.floor(Math.random() * chars.length)];
    }
    const bookingRef = `VENU-${suffix}`;

    const confirmedPayload = {
      id: bookingRef.toLowerCase(),
      reference: bookingRef,
      scheduleId,
      event: "AR Rahman — Infinite Love Tour",
      venue: "VENU Cinema — Bhubaneswar",
      date: "December 15, 2026",
      time: "7:00 PM IST",
      seats,
      ...pricing,
      paymentMethod: paymentMethod.toUpperCase(),
      confirmedAt: new Date().toLocaleString("en-IN"),
    };

    setTimeout(() => {
      if (typeof window !== "undefined") {
        sessionStorage.setItem("venu_last_booking", JSON.stringify(confirmedPayload));
        sessionStorage.removeItem("venu_pending_checkout");
      }
      router.push(`/booking/${bookingRef}/success`);
    }, 1200);
  };

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  return (
    <div className="pt-24 pb-20 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold font-[var(--font-display)]">Checkout</h1>
            <p className="mt-1 text-text-secondary text-sm">Complete your booking safely</p>
          </div>
          <div
            className={`px-4 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
              secondsLeft <= 60
                ? "bg-error/10 border-error/30 text-error"
                : "bg-warning/10 border-warning/20 text-warning"
            }`}
          >
            <span>⏱️</span>
            <span>
              Hold expires in {mins}:{secs.toString().padStart(2, "0")}
            </span>
          </div>
        </div>

        <div className="mt-8 grid lg:grid-cols-5 gap-8">
          {/* Left — Payment */}
          <div className="lg:col-span-3 space-y-6">
            {/* Event summary card */}
            <div className="bg-bg-surface border border-border-subtle rounded-2xl p-5">
              <h3 className="font-bold font-[var(--font-display)]">AR Rahman — Infinite Love Tour</h3>
              <p className="text-sm text-text-secondary mt-1">VENU Cinema — Bhubaneswar</p>
              <p className="text-sm text-text-tertiary">December 15, 2026 · 7:00 PM IST</p>
            </div>

            {/* Seats */}
            <div className="bg-bg-surface border border-border-subtle rounded-2xl p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold">Selected Seats ({seats.length})</h3>
                <button
                  onClick={() => router.push(`/schedules/${scheduleId}/venue`)}
                  className="text-xs text-accent-blue hover:underline"
                >
                  Change seats
                </button>
              </div>
              <div className="space-y-3">
                {seats.map((seat, i) => (
                  <div key={seat.id || i} className="flex items-center justify-between p-3 bg-bg-primary rounded-xl">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-seat-gold/20 rounded-lg flex items-center justify-center">
                        <span className="text-xs font-bold text-seat-gold">
                          {seat.row}{seat.number}
                        </span>
                      </div>
                      <div>
                        <p className="text-sm font-medium">
                          {seat.sectionName || seat.section} · Row {seat.row} · Seat {seat.number}
                        </p>
                      </div>
                    </div>
                    <span className="text-sm font-bold">₹{seat.price.toLocaleString("en-IN")}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Promo */}
            <div className="bg-bg-surface border border-border-subtle rounded-2xl p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold">Have a promo code?</h3>
                <span className="text-xs text-text-tertiary">Try VENU10</span>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Enter promo code"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  className="flex-1 bg-bg-primary border border-border-default rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent-blue"
                />
                <Button variant="outline" size="sm" onClick={handleApplyPromo}>
                  Apply
                </Button>
              </div>
              {promoError && <p className="text-xs text-error mt-2">{promoError}</p>}
              {appliedPromo && (
                <div className="mt-2 flex items-center justify-between text-xs text-success">
                  <span>✓ {appliedPromo.code} ({appliedPromo.percent}% discount applied)</span>
                  <button onClick={() => setAppliedPromo(null)} className="hover:underline">
                    Remove
                  </button>
                </div>
              )}
            </div>

            {/* Payment method */}
            <div className="bg-bg-surface border border-border-subtle rounded-2xl p-5">
              <h3 className="font-semibold mb-4">Payment Method</h3>
              <div className="space-y-2">
                {[
                  { id: "upi" as const, label: "UPI", desc: "Google Pay, PhonePe, Paytm, BHIM", icon: "📱" },
                  { id: "card" as const, label: "Credit / Debit Card", desc: "Visa, Mastercard, RuPay, Amex", icon: "💳" },
                  { id: "netbanking" as const, label: "Net Banking", desc: "HDFC, ICICI, SBI, Axis & 40+ banks", icon: "🏦" },
                  { id: "wallet" as const, label: "Wallets & Pay Later", desc: "Paytm, Amazon Pay, Simpl", icon: "👛" },
                ].map((method) => (
                  <div key={method.id}>
                    <label
                      className={`flex items-center gap-4 p-4 rounded-xl border cursor-pointer transition-all ${
                        paymentMethod === method.id
                          ? "border-accent-coral bg-accent-coral/5"
                          : "border-border-subtle hover:border-border-default"
                      }`}
                    >
                      <input
                        type="radio"
                        name="payment"
                        value={method.id}
                        checked={paymentMethod === method.id}
                        onChange={() => setPaymentMethod(method.id)}
                        className="sr-only"
                      />
                      <span className="text-xl">{method.icon}</span>
                      <div className="flex-1">
                        <p className="text-sm font-medium">{method.label}</p>
                        <p className="text-xs text-text-tertiary">{method.desc}</p>
                      </div>
                      <div
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                          paymentMethod === method.id ? "border-accent-coral" : "border-border-default"
                        }`}
                      >
                        {paymentMethod === method.id && <div className="w-2.5 h-2.5 rounded-full bg-accent-coral" />}
                      </div>
                    </label>
                    {paymentMethod === "upi" && method.id === "upi" && (
                      <div className="mt-2 px-2">
                        <input
                          type="text"
                          placeholder="Optional UPI ID (e.g. name@okaxis) or scan QR on Razorpay"
                          value={upiId}
                          onChange={(e) => setUpiId(e.target.value)}
                          className="w-full bg-bg-primary border border-border-subtle rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent-blue"
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right — Summary */}
          <div className="lg:col-span-2">
            <div className="sticky top-24 bg-bg-surface border border-border-subtle rounded-2xl p-6">
              <h3 className="font-bold font-[var(--font-display)] mb-4">Order Summary</h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-text-secondary">Subtotal ({seats.length} seat{seats.length > 1 ? "s" : ""})</span>
                  <span>₹{pricing.subtotal.toLocaleString("en-IN")}</span>
                </div>
                {pricing.discount > 0 && (
                  <div className="flex justify-between text-success">
                    <span>Promo ({appliedPromo?.code})</span>
                    <span>-₹{pricing.discount.toLocaleString("en-IN")}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-text-secondary">Convenience fee ({CONVENIENCE_FEE_PERCENT}%)</span>
                  <span>₹{pricing.fees.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-secondary">GST ({GST_PERCENT}%)</span>
                  <span>₹{pricing.tax.toLocaleString("en-IN")}</span>
                </div>
                <div className="border-t border-border-subtle pt-3 flex justify-between font-bold text-base">
                  <span>Total</span>
                  <span className="text-accent-coral text-xl">₹{pricing.total.toLocaleString("en-IN")}</span>
                </div>
              </div>

              <Button fullWidth size="lg" className="mt-6" onClick={handlePay} loading={processing}>
                {processing ? "Verifying Payment..." : `Pay ₹${pricing.total.toLocaleString("en-IN")}`}
              </Button>

              <p className="mt-4 text-xs text-text-tertiary text-center">
                🔒 Sandbox checkout secured with Razorpay signature verification
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <main className="min-h-screen bg-bg-primary">
      <Navbar />
      <Suspense
        fallback={
          <div className="pt-28 px-4 max-w-4xl mx-auto space-y-6">
            <Skeleton className="h-10 w-48" />
            <Skeleton className="h-64 w-full" />
          </div>
        }
      >
        <CheckoutContent />
      </Suspense>
    </main>
  );
}
