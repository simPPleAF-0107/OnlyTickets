"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import type { PaymentMethodType } from "@venu/shared-types";
import Navbar from "@/components/layout/Navbar";
import Button from "@/components/ui/Button";
import Skeleton from "@/components/ui/Skeleton";
import { useBookingDetail } from "@/hooks/useApi";
import { useBookingStore } from "@/stores/bookingStore";
import { venuApi, ApiError } from "@/lib/api";

function CheckoutContent() {
  const params = useParams();
  const router = useRouter();
  const bookingId = (params?.id as string) || "";

  const { data: booking, isLoading, isError, refetch } = useBookingDetail(bookingId);
  const applyPromo = useBookingStore((s) => s.applyPromo);

  const [promoCode, setPromoCode] = useState("");
  const [promoError, setPromoError] = useState("");
  const [applyingPromo, setApplyingPromo] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"upi" | "card" | "netbanking" | "wallet">("upi");
  const [upiId, setUpiId] = useState("");
  const [processing, setProcessing] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number>(600);

  // Sync live countdown with server expires_at timestamp
  useEffect(() => {
    if (!booking?.expires_at) return;
    const computeRemaining = () => {
      const diffSec = Math.max(0, Math.floor((new Date(booking.expires_at).getTime() - Date.now()) / 1000));
      setSecondsLeft(diffSec);
    };
    computeRemaining();
    const timer = setInterval(computeRemaining, 1000);
    return () => clearInterval(timer);
  }, [booking?.expires_at]);

  const handleApplyPromo = async () => {
    const normalized = promoCode.trim().toUpperCase();
    setPromoError("");
    if (!normalized) {
      setPromoError("Enter a promo code");
      return;
    }
    setApplyingPromo(true);
    try {
      await applyPromo(bookingId, normalized);
      await refetch();
      toast.success(`${normalized} applied!`);
    } catch (err) {
      setPromoError(err instanceof Error ? err.message : "Invalid promo code");
    } finally {
      setApplyingPromo(false);
    }
  };

  const handlePay = async () => {
    if (!booking) return;
    if (secondsLeft === 0 || booking.status === "EXPIRED") {
      toast.error("Seat hold expired. Please select seats again.");
      router.push(`/schedules/${booking.event_schedule_id ?? "demo"}/venue`);
      return;
    }

    setProcessing(true);
    try {
      const gatewayMethod = paymentMethod.toUpperCase() as PaymentMethodType;
      const orderRes = await venuApi.payments.createOrder(booking.id, gatewayMethod);
      const orderId = orderRes.data?.order_id ?? `ord_${booking.id}`;

      const verifyRes = await venuApi.payments.verify(
        booking.id,
        `pay_sandbox_${orderId}`,
        "",
        orderId,
      );
      if (verifyRes.data?.status === "CONFIRMED") {
        toast.success("Booking confirmed!");
        router.push(`/booking/${booking.id}/success`);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        toast.error(err.message);
      } else {
        toast.error("Payment verification failed. Please retry.");
      }
    } finally {
      setProcessing(false);
    }
  };

  if (isLoading) {
    return (
      <div className="pt-28 px-4 max-w-4xl mx-auto space-y-6">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (isError || !booking) {
    return (
      <div className="pt-28 px-4 max-w-xl mx-auto text-center">
        <h1 className="text-2xl font-bold font-[var(--font-display)]">Booking session unavailable</h1>
        <p className="text-text-secondary mt-2 text-sm">
          Sign in with your verified account or select seats from the 3D venue viewer to start checkout.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/schedules/demo/venue">
            <Button>Open 3D Venue →</Button>
          </Link>
          <Link href="/auth/login">
            <Button variant="outline">Sign In</Button>
          </Link>
        </div>
      </div>
    );
  }

  const seats = booking.seats ?? [];
  const subtotalInr = Math.round(booking.subtotal_minor / 100);
  const discountInr = Math.round(booking.discount_minor / 100);
  const feesInr = Math.round(booking.fees_minor / 100);
  const taxInr = Math.round(booking.tax_minor / 100);
  const totalInr = Math.round(booking.total_minor / 100);
  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  return (
    <div className="pt-24 pb-20 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-mono text-text-tertiary">{booking.booking_reference}</p>
            <h1 className="text-2xl sm:text-3xl font-bold font-[var(--font-display)]">Checkout</h1>
          </div>
          <div
            className={`px-4 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
              secondsLeft <= 60
                ? "bg-error/10 border-error/30 text-error"
                : "bg-warning/10 border-warning/20 text-warning"
            }`}
          >
            <span>⏱️</span>
            <span>Hold expires in {mins}:{secs.toString().padStart(2, "0")}</span>
          </div>
        </div>

        <div className="mt-8 grid lg:grid-cols-5 gap-8">
          <div className="lg:col-span-3 space-y-6">
            <div className="bg-bg-surface border border-border-subtle rounded-2xl p-5">
              <h3 className="font-bold font-[var(--font-display)]">
                {booking.event_title || "Selected Event"}
              </h3>
              <p className="text-sm text-text-secondary mt-1">{booking.venue_name || "VENU Cinema"}</p>
              {booking.schedule_starts_at && (
                <p className="text-sm text-text-tertiary">
                  {new Date(booking.schedule_starts_at).toLocaleString("en-IN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </p>
              )}
            </div>

            <div className="bg-bg-surface border border-border-subtle rounded-2xl p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold">Held Seats ({seats.length})</h3>
                <Link
                  href={`/schedules/${booking.event_schedule_id ?? "demo"}/venue`}
                  className="text-xs text-accent-blue hover:underline"
                >
                  Back to 3D Venue
                </Link>
              </div>
              <div className="space-y-3">
                {seats.map((seat) => (
                  <div key={seat.seat_id} className="flex items-center justify-between p-3 bg-bg-primary rounded-xl">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-seat-gold/20 rounded-lg flex items-center justify-center">
                        <span className="text-xs font-bold text-seat-gold">
                          {seat.row}{seat.number}
                        </span>
                      </div>
                      <p className="text-sm font-medium">
                        {seat.category} ({seat.section}) · Row {seat.row} · Seat {seat.number}
                      </p>
                    </div>
                    <span className="text-sm font-bold">
                      ₹{Math.round(seat.price_minor / 100).toLocaleString("en-IN")}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-bg-surface border border-border-subtle rounded-2xl p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold">Have a promo code?</h3>
                <span className="text-xs text-text-tertiary">Try VENU10 or FIRST5</span>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Enter promo code"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  className="flex-1 bg-bg-primary border border-border-default rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent-blue"
                />
                <Button variant="outline" size="sm" loading={applyingPromo} onClick={handleApplyPromo}>
                  Apply
                </Button>
              </div>
              {promoError && <p className="text-xs text-error mt-2">{promoError}</p>}
              {booking.promo_code && (
                <p className="mt-2 text-xs text-success">✓ {booking.promo_code} applied server-side</p>
              )}
            </div>

            <div className="bg-bg-surface border border-border-subtle rounded-2xl p-5">
              <h3 className="font-semibold mb-4">Payment Method (Sandbox)</h3>
              <div className="space-y-2">
                {[
                  { id: "upi" as const, label: "UPI", desc: "Google Pay, PhonePe, Paytm, BHIM", icon: "📱" },
                  { id: "card" as const, label: "Credit / Debit Card", desc: "Visa, Mastercard, RuPay", icon: "💳" },
                  { id: "netbanking" as const, label: "Net Banking", desc: "All major Indian banks", icon: "🏦" },
                  { id: "wallet" as const, label: "Wallets", desc: "Paytm, Amazon Pay", icon: "👛" },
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
                          placeholder="Optional UPI ID (e.g. name@okaxis)"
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

          <div className="lg:col-span-2">
            <div className="sticky top-24 bg-bg-surface border border-border-subtle rounded-2xl p-6">
              <h3 className="font-bold font-[var(--font-display)] mb-4">Order Summary</h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-text-secondary">Subtotal ({seats.length} seat{seats.length > 1 ? "s" : ""})</span>
                  <span>₹{subtotalInr.toLocaleString("en-IN")}</span>
                </div>
                {discountInr > 0 && (
                  <div className="flex justify-between text-success">
                    <span>Promo ({booking.promo_code})</span>
                    <span>-₹{discountInr.toLocaleString("en-IN")}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-text-secondary">Convenience fee</span>
                  <span>₹{feesInr.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-secondary">GST (18%)</span>
                  <span>₹{taxInr.toLocaleString("en-IN")}</span>
                </div>
                <div className="border-t border-border-subtle pt-3 flex justify-between font-bold text-base">
                  <span>Total</span>
                  <span className="text-accent-coral text-xl">₹{totalInr.toLocaleString("en-IN")}</span>
                </div>
              </div>

              <Button fullWidth size="lg" className="mt-6" onClick={handlePay} loading={processing}>
                {processing ? "Verifying Payment..." : `Pay ₹${totalInr.toLocaleString("en-IN")}`}
              </Button>

              <p className="mt-4 text-xs text-text-tertiary text-center">
                🔒 Sandbox order &amp; server confirmation backed by PostgreSQL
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
