"use client";

import { Suspense, useMemo } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Skeleton from "@/components/ui/Skeleton";
import { useBookingDetail } from "@/hooks/useApi";

/** Generate deterministic 11x11 QR-style visual matrix from ticket/booking hash. */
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
  const bookingId = (params?.id as string) || "";
  const { data: booking, isLoading } = useBookingDetail(bookingId);

  const primaryTicket = booking?.tickets?.[0];
  const qrSeed = primaryTicket?.qr_data_hash || booking?.booking_reference || bookingId || "VENU";
  const qrCells = useMemo(() => buildQrPattern(qrSeed), [qrSeed]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-bg-primary flex items-center justify-center p-4">
        <Skeleton className="w-full max-w-lg h-[520px] rounded-2xl" />
      </div>
    );
  }

  if (!booking) {
    return (
      <main className="min-h-screen bg-bg-primary flex items-center justify-center p-4">
        <div className="max-w-md text-center">
          <h1 className="text-2xl font-bold font-[var(--font-display)]">Ticket details require sign-in</h1>
          <p className="text-sm text-text-secondary mt-2">
            Sign in with your booking account to view confirmed tickets and QR codes.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/auth/login"><Button>Sign In</Button></Link>
            <Link href="/home"><Button variant="outline">Home</Button></Link>
          </div>
        </div>
      </main>
    );
  }

  const seats = booking.seats ?? [];
  const tickets = booking.tickets ?? [];
  const totalInr = Math.round(booking.total_minor / 100);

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

        <div className="mt-8 bg-bg-surface border border-border-subtle rounded-2xl overflow-hidden text-left">
          <div className="p-5 bg-gradient-to-r from-accent-coral/10 to-accent-blue/10 border-b border-border-subtle">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-text-tertiary">Booking Reference</p>
                <p className="text-xl font-bold font-[var(--font-display)] tracking-wider mt-0.5">
                  {booking.booking_reference}
                </p>
              </div>
              <Badge variant="success" size="md">{booking.status}</Badge>
            </div>
          </div>

          <div className="p-5 space-y-3">
            <div>
              <p className="text-xs text-text-tertiary">Event</p>
              <p className="font-bold">{booking.event_title || "Confirmed Event"}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs text-text-tertiary">Venue</p>
                <p className="text-sm">{booking.venue_name || "VENU Cinema"}</p>
              </div>
              <div>
                <p className="text-xs text-text-tertiary">Date &amp; Time</p>
                <p className="text-sm">
                  {booking.schedule_starts_at
                    ? new Date(booking.schedule_starts_at).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })
                    : "Scheduled"}
                </p>
              </div>
            </div>
            <div>
              <p className="text-xs text-text-tertiary mb-1.5">Seats &amp; Ticket Codes ({seats.length})</p>
              <div className="space-y-1.5">
                {seats.map((seat, i) => (
                  <div
                    key={seat.seat_id}
                    className="flex items-center justify-between px-3 py-2 bg-seat-gold/10 border border-seat-gold/20 rounded-lg text-sm"
                  >
                    <span className="font-medium">
                      {seat.section} · {seat.row}{seat.number}
                    </span>
                    <span className="font-mono text-xs text-accent-coral">
                      {tickets[i]?.ticket_code ?? booking.booking_reference}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="pt-3 border-t border-border-subtle flex justify-between">
              <span className="text-text-secondary">Amount Paid</span>
              <span className="font-bold text-lg text-accent-coral">
                ₹{totalInr.toLocaleString("en-IN")}
              </span>
            </div>
          </div>

          <div className="p-5 border-t border-dashed border-border-default text-center">
            <div className="inline-flex items-center justify-center p-3 bg-white rounded-xl mb-3">
              <svg
                width="110"
                height="110"
                viewBox="0 0 11 11"
                shapeRendering="crispEdges"
                aria-label={`QR ticket for ${booking.booking_reference}`}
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
          <Link href="/account/bookings" className="w-full">
            <Button fullWidth>My Bookings →</Button>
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
