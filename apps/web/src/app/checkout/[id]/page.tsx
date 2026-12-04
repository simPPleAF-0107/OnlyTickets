"use client";

import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { useState } from "react";

const BOOKING = {
  id: "bk-001",
  reference: "VENU-A3K9X7",
  event: "AR Rahman — Infinite Love Tour",
  venue: "Kalinga Stadium, Bhubaneswar",
  date: "December 15, 2026",
  time: "7:00 PM IST",
  seats: [
    { section: "Gold", row: "F", number: "7", price: 3500 },
    { section: "Gold", row: "F", number: "8", price: 3500 },
  ],
  subtotal: 7000,
  fees: 200,
  tax: 1296,
  total: 8496,
};

export default function CheckoutPage() {
  const [promoCode, setPromoCode] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("upi");
  const [processing, setProcessing] = useState(false);

  const handlePay = () => {
    setProcessing(true);
    setTimeout(() => {
      window.location.href = `/booking/${BOOKING.id}/success`;
    }, 2000);
  };

  return (
    <main className="min-h-screen bg-bg-primary">
      <Navbar />
      <div className="pt-24 pb-20 px-4">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-2xl sm:text-3xl font-bold font-[var(--font-display)]">Checkout</h1>
          <p className="mt-1 text-text-secondary text-sm">Complete your booking</p>

          <div className="mt-8 grid lg:grid-cols-5 gap-8">
            {/* Left — Payment */}
            <div className="lg:col-span-3 space-y-6">
              {/* Event summary card */}
              <div className="bg-bg-surface border border-border-subtle rounded-2xl p-5">
                <h3 className="font-bold font-[var(--font-display)]">{BOOKING.event}</h3>
                <p className="text-sm text-text-secondary mt-1">{BOOKING.venue}</p>
                <p className="text-sm text-text-tertiary">{BOOKING.date} · {BOOKING.time}</p>
              </div>

              {/* Seats */}
              <div className="bg-bg-surface border border-border-subtle rounded-2xl p-5">
                <h3 className="font-semibold mb-4">Selected Seats</h3>
                <div className="space-y-3">
                  {BOOKING.seats.map((seat, i) => (
                    <div key={i} className="flex items-center justify-between p-3 bg-bg-primary rounded-xl">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-seat-gold/20 rounded-lg flex items-center justify-center">
                          <span className="text-xs font-bold text-seat-gold">💺</span>
                        </div>
                        <div>
                          <p className="text-sm font-medium">{seat.section} · Row {seat.row} · Seat {seat.number}</p>
                        </div>
                      </div>
                      <span className="text-sm font-bold">₹{seat.price.toLocaleString("en-IN")}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Promo */}
              <div className="bg-bg-surface border border-border-subtle rounded-2xl p-5">
                <h3 className="font-semibold mb-3">Have a promo code?</h3>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Enter code"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value)}
                    className="flex-1 bg-bg-primary border border-border-default rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent-blue"
                  />
                  <Button variant="outline" size="sm">Apply</Button>
                </div>
              </div>

              {/* Payment method */}
              <div className="bg-bg-surface border border-border-subtle rounded-2xl p-5">
                <h3 className="font-semibold mb-4">Payment Method</h3>
                <div className="space-y-2">
                  {[
                    { id: "upi", label: "UPI", desc: "Google Pay, PhonePe, Paytm", icon: "📱" },
                    { id: "card", label: "Credit / Debit Card", desc: "Visa, Mastercard, RuPay", icon: "💳" },
                    { id: "netbanking", label: "Net Banking", desc: "All major banks", icon: "🏦" },
                    { id: "wallet", label: "Wallets", desc: "Paytm, Mobikwik", icon: "👛" },
                  ].map((method) => (
                    <label
                      key={method.id}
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
                        onChange={(e) => setPaymentMethod(e.target.value)}
                        className="sr-only"
                      />
                      <span className="text-xl">{method.icon}</span>
                      <div className="flex-1">
                        <p className="text-sm font-medium">{method.label}</p>
                        <p className="text-xs text-text-tertiary">{method.desc}</p>
                      </div>
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                        paymentMethod === method.id ? "border-accent-coral" : "border-border-default"
                      }`}>
                        {paymentMethod === method.id && <div className="w-2.5 h-2.5 rounded-full bg-accent-coral" />}
                      </div>
                    </label>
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
                    <span className="text-text-secondary">Subtotal ({BOOKING.seats.length} seats)</span>
                    <span>₹{BOOKING.subtotal.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-secondary">Convenience fee</span>
                    <span>₹{BOOKING.fees.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-secondary">GST (18%)</span>
                    <span>₹{BOOKING.tax.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="border-t border-border-subtle pt-3 flex justify-between font-bold text-base">
                    <span>Total</span>
                    <span className="text-accent-coral text-xl">₹{BOOKING.total.toLocaleString("en-IN")}</span>
                  </div>
                </div>

                <Button fullWidth size="lg" className="mt-6" onClick={handlePay} loading={processing}>
                  {processing ? "Processing..." : `Pay ₹${BOOKING.total.toLocaleString("en-IN")}`}
                </Button>

                <p className="mt-4 text-xs text-text-tertiary text-center">
                  🔒 Secured by Razorpay. Your payment info is encrypted.
                </p>

                <div className="mt-4 p-3 bg-warning/10 border border-warning/20 rounded-xl">
                  <p className="text-xs text-warning flex items-center gap-1.5">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    Seats held for 10:00 minutes
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
