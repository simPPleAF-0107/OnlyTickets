"use client";

import Link from "next/link";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";

const BOOKING = {
  reference: "VENU-A3K9X7",
  event: "AR Rahman — Infinite Love Tour",
  venue: "Kalinga Stadium, Bhubaneswar",
  date: "December 15, 2026",
  time: "7:00 PM IST",
  seats: [
    { section: "Gold", row: "F", number: "7" },
    { section: "Gold", row: "F", number: "8" },
  ],
  total: 8496,
};

export default function BookingSuccessPage() {
  return (
    <main className="min-h-screen bg-bg-primary flex items-center justify-center p-4">
      {/* Background effects */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/3 left-1/4 w-72 h-72 bg-success/5 rounded-full blur-[120px]" />
        <div className="absolute bottom-1/3 right-1/4 w-72 h-72 bg-accent-coral/5 rounded-full blur-[120px]" />
      </div>

      <div className="relative max-w-lg w-full text-center animate-fade-in-up">
        {/* Success icon */}
        <div className="inline-flex items-center justify-center w-20 h-20 bg-success/15 rounded-full mb-6">
          <div className="w-14 h-14 bg-success/20 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-success" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
          </div>
        </div>

        <h1 className="text-3xl font-extrabold font-[var(--font-display)]">Booking Confirmed!</h1>
        <p className="mt-2 text-text-secondary">Your tickets are ready</p>

        {/* Ticket card */}
        <div className="mt-8 bg-bg-surface border border-border-subtle rounded-2xl overflow-hidden text-left">
          {/* Header */}
          <div className="p-5 bg-gradient-to-r from-accent-coral/10 to-accent-blue/10 border-b border-border-subtle">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-text-tertiary">Booking Reference</p>
                <p className="text-xl font-bold font-[var(--font-display)] tracking-wider mt-0.5">{BOOKING.reference}</p>
              </div>
              <Badge variant="success" size="md">Confirmed ✓</Badge>
            </div>
          </div>

          {/* Event info */}
          <div className="p-5 space-y-3">
            <div>
              <p className="text-xs text-text-tertiary">Event</p>
              <p className="font-bold">{BOOKING.event}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs text-text-tertiary">Venue</p>
                <p className="text-sm">{BOOKING.venue}</p>
              </div>
              <div>
                <p className="text-xs text-text-tertiary">Date & Time</p>
                <p className="text-sm">{BOOKING.date}</p>
                <p className="text-sm text-text-secondary">{BOOKING.time}</p>
              </div>
            </div>
            <div>
              <p className="text-xs text-text-tertiary mb-1.5">Seats</p>
              <div className="flex flex-wrap gap-2">
                {BOOKING.seats.map((seat, i) => (
                  <span key={i} className="px-3 py-1.5 bg-seat-gold/10 border border-seat-gold/20 rounded-lg text-sm font-medium">
                    {seat.section} · {seat.row}{seat.number}
                  </span>
                ))}
              </div>
            </div>
            <div className="pt-3 border-t border-border-subtle flex justify-between">
              <span className="text-text-secondary">Amount Paid</span>
              <span className="font-bold text-lg">₹{BOOKING.total.toLocaleString("en-IN")}</span>
            </div>
          </div>

          {/* QR Code area */}
          <div className="p-5 border-t border-dashed border-border-default text-center">
            <div className="inline-flex items-center justify-center w-32 h-32 bg-white rounded-xl mb-3">
              <div className="w-28 h-28 bg-bg-primary rounded-lg flex items-center justify-center">
                <span className="text-4xl">📱</span>
              </div>
            </div>
            <p className="text-xs text-text-tertiary">Show this QR at the venue entrance</p>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-6 flex flex-col sm:flex-row gap-3">
          <Button fullWidth variant="outline" onClick={() => window.print()}>
            📥 Download Ticket
          </Button>
          <Link href="/home" className="w-full">
            <Button fullWidth>
              Explore More Events →
            </Button>
          </Link>
        </div>
      </div>
    </main>
  );
}
