"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";

interface ConfirmedBookingData {
  reference: string;
  event: string;
  venue: string;
  date: string;
  time: string;
  seats: Array<{ section?: string; sectionName?: string; row: string; number: string }>;
  total: number;
  paymentMethod?: string;
}

const DEFAULT_BOOKING: ConfirmedBookingData = {
  reference: "VENU-A3K9X7",
  event: "AR Rahman — Infinite Love Tour",
  venue: "VENU Cinema — Bhubaneswar",
  date: "December 15, 2026",
  time: "7:00 PM IST",
  seats: [
    { sectionName: "Gold", row: "F", number: "7" },
    { sectionName: "Gold", row: "F", number: "8" },
  ],
  total: 8496,
  paymentMethod: "UPI",
};

/** Generate deterministic 11x11 QR-style visual matrix from booking reference. */
function buildQrPattern(seedText: string): boolean[] {
  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i++) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const size = 11;
  const cells: boolean[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const topLeft = r < 3 && c < 3;
      const topRight = r < 3 && c >= size - 3;
      const bottomLeft = r >= size - 3 && c < 3;
      if (topLeft || topRight || bottomLeft) {
        cells.push(true);
      } else {
        hash = (hash * 1664525 + 1013904223) >>> 0;
        cells.push((hash & 1) === 1);
      }
    }
  }
  return cells;
}

function BookingSuccessContent() {
  const params = useParams();
  const routeRef = (params?.id as string) || DEFAULT_BOOKING.reference;
  const [booking, setBooking] = useState<ConfirmedBookingData>({
    ...DEFAULT_BOOKING,
    reference: routeRef.toUpperCase(),
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = sessionStorage.getItem("venu_last_booking");
    if (!saved) return;
    try {
      const parsed = JSON.parse(saved);
      if (parsed && parsed.reference) {
        setBooking(parsed);
      }
    } catch {
      // Ignore parse failure
    }
  }, []);

  const qrCells = useMemo(() => buildQrPattern(booking.reference), [booking.reference]);

  return (
    <main className="min-h-screen bg-bg-primary flex items-center justify-center p-4">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/3 left-1/4 w-72 h-72 bg-success/5 rounded-full blur-[120px]" />
        <div className="absolute bottom-1/3 right-1/4 w-72 h-72 bg-accent-coral/5 rounded-full blur-[120px]" />
      </div>

      <div className="relative max-w-lg w-full text-center animate-fade-in-up">
        <div className="inline-flex items-center justify-center w-20 h-20 bg-success/15 rounded-full mb-6">
          <div className="w-14 h-14 bg-success/20 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-success" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
          </div>
        </div>

        <h1 className="text-3xl font-extrabold font-[var(--font-display)]">Booking Confirmed!</h1>
        <p className="mt-2 text-text-secondary">Your digital tickets are ready for entry</p>

        {/* Ticket card */}
        <div className="mt-8 bg-bg-surface border border-border-subtle rounded-2xl overflow-hidden text-left">
          <div className="p-5 bg-gradient-to-r from-accent-coral/10 to-accent-blue/10 border-b border-border-subtle">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-text-tertiary">Booking Reference</p>
                <p className="text-xl font-bold font-[var(--font-display)] tracking-wider mt-0.5">
                  {booking.reference}
                </p>
              </div>
              <Badge variant="success" size="md">Confirmed ✓</Badge>
            </div>
          </div>

          <div className="p-5 space-y-3">
            <div>
              <p className="text-xs text-text-tertiary">Event</p>
              <p className="font-bold">{booking.event}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs text-text-tertiary">Venue</p>
                <p className="text-sm">{booking.venue}</p>
              </div>
              <div>
                <p className="text-xs text-text-tertiary">Date &amp; Time</p>
                <p className="text-sm">{booking.date}</p>
                <p className="text-sm text-text-secondary">{booking.time}</p>
              </div>
            </div>
            <div>
              <p className="text-xs text-text-tertiary mb-1.5">Seats ({booking.seats.length})</p>
              <div className="flex flex-wrap gap-2">
                {booking.seats.map((seat, i) => (
                  <span
                    key={i}
                    className="px-3 py-1.5 bg-seat-gold/10 border border-seat-gold/20 rounded-lg text-sm font-medium"
                  >
                    {seat.sectionName || seat.section} · {seat.row}{seat.number}
                  </span>
                ))}
              </div>
            </div>
            <div className="pt-3 border-t border-border-subtle flex justify-between">
              <span className="text-text-secondary">
                Amount Paid {booking.paymentMethod ? `(${booking.paymentMethod})` : ""}
              </span>
              <span className="font-bold text-lg text-accent-coral">
                ₹{booking.total.toLocaleString("en-IN")}
              </span>
            </div>
          </div>

          {/* Deterministic SVG QR Code */}
          <div className="p-5 border-t border-dashed border-border-default text-center">
            <div className="inline-flex items-center justify-center p-3 bg-white rounded-xl mb-3">
              <svg
                width="110"
                height="110"
                viewBox="0 0 11 11"
                shapeRendering="crispEdges"
                aria-label={`QR ticket for ${booking.reference}`}
              >
                <rect width="11" height="11" fill="#FFFFFF" />
                {qrCells.map((filled, idx) =>
                  filled ? (
                    <rect
                      key={idx}
                      x={idx % 11}
                      y={Math.floor(idx / 11)}
                      width="1"
                      height="1"
                      fill="#0B0C0F"
                    />
                  ) : null,
                )}
              </svg>
            </div>
            <p className="text-xs text-text-tertiary">Show this QR code at the venue entrance gate</p>
          </div>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row gap-3">
          <Button fullWidth variant="outline" onClick={() => window.print()}>
            📥 Print / Save Ticket
          </Button>
          <Link href="/home" className="w-full">
            <Button fullWidth>Explore More Events →</Button>
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function BookingSuccessPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-bg-primary" />}>
      <BookingSuccessContent />
    </Suspense>
  );
}
