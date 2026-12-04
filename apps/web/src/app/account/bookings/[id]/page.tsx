"use client";

import { Suspense, useMemo } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Skeleton from "@/components/ui/Skeleton";
import { useBookingDetail } from "@/hooks/useApi";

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
      if ((r < 3 && c < 3) || (r < 3 && c >= size - 3) || (r >= size - 3 && c < 3)) {
        cells.push(true);
      } else {
        hash = (hash * 1664525 + 1013904223) >>> 0;
        cells.push((hash & 1) === 1);
      }
    }
  }
  return cells;
}

function BookingDetailContent() {
  const params = useParams();
  const bookingId = (params?.id as string) || "";
  const { data: booking, isLoading } = useBookingDetail(bookingId);

  const primaryTicket = booking?.tickets?.[0];
  const qrCells = useMemo(
    () => buildQrPattern(primaryTicket?.qr_data_hash || booking?.booking_reference || bookingId),
    [primaryTicket?.qr_data_hash, booking?.booking_reference, bookingId],
  );

  if (isLoading) {
    return <BookingDetailSkeleton />;
  }

  if (!booking) {
    return (
      <div className="pt-28 px-4 max-w-xl mx-auto text-center">
        <h1 className="text-2xl font-bold font-[var(--font-display)]">Booking not found</h1>
        <p className="text-sm text-text-secondary mt-2">
          Sign in with the account that created this booking to view ticket details.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/account/bookings"><Button>My Bookings</Button></Link>
          <Link href="/auth/login"><Button variant="outline">Sign In</Button></Link>
        </div>
      </div>
    );
  }

  const seats = booking.seats ?? [];
  const tickets = booking.tickets ?? [];
  const subtotalInr = Math.round(booking.subtotal_minor / 100);
  const feesInr = Math.round(booking.fees_minor / 100);
  const taxInr = Math.round(booking.tax_minor / 100);
  const discountInr = Math.round(booking.discount_minor / 100);
  const totalInr = Math.round(booking.total_minor / 100);

  const statusColors: Record<string, "success" | "warning" | "error" | "default"> = {
    CONFIRMED: "success",
    PENDING_PAYMENT: "warning",
    CANCELLED: "error",
    EXPIRED: "error",
  };

  return (
    <div className="pt-24 px-4 max-w-3xl mx-auto pb-20">
      <div className="flex items-center justify-between mb-8">
        <div>
          <p className="text-text-tertiary text-sm mb-1">Booking Reference</p>
          <h1 className="text-3xl font-bold font-[var(--font-display)]">{booking.booking_reference}</h1>
        </div>
        <Badge variant={statusColors[booking.status] || "default"}>
          {booking.status}
        </Badge>
      </div>

      <div className="bg-bg-surface border border-border-subtle rounded-2xl overflow-hidden mb-6">
        <div className="relative h-48 cinematic-overlay">
          <img
            src={booking.cover_image_url || "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=600"}
            alt={booking.event_title || "Event"}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="p-6">
          <h2 className="text-xl font-bold font-[var(--font-display)]">
            {booking.event_title || "Booked Event"}
          </h2>
          <div className="mt-3 grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-text-tertiary">Venue</p>
              <p className="font-medium">{booking.venue_name || "VENU Cinema"}</p>
            </div>
            <div>
              <p className="text-text-tertiary">Date &amp; Time</p>
              <p className="font-medium">
                {booking.schedule_starts_at
                  ? new Date(booking.schedule_starts_at).toLocaleString("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })
                  : "Scheduled"}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-bg-surface border border-border-subtle rounded-2xl p-6 mb-6">
        <h3 className="font-semibold text-sm text-text-secondary mb-4">YOUR TICKETS</h3>

        <div className="flex flex-col items-center py-4">
          <div className="p-3 bg-white rounded-2xl mb-4">
            <svg width="144" height="144" viewBox="0 0 11 11" shapeRendering="crispEdges">
              <rect width="11" height="11" fill="#FFFFFF" />
              {qrCells.map((filled, idx) =>
                filled ? (
                  <rect key={idx} x={idx % 11} y={Math.floor(idx / 11)} width="1" height="1" fill="#0B0C0F" />
                ) : null,
              )}
            </svg>
          </div>
          {primaryTicket && (
            <p className="text-xs font-mono text-accent-coral mb-1">{primaryTicket.ticket_code}</p>
          )}
          <p className="text-xs text-text-tertiary text-center max-w-xs">
            Show this QR code at the venue entrance.
          </p>
        </div>

        <div className="border-t border-dashed border-border-default my-4" />

        <h3 className="font-semibold text-sm text-text-secondary mb-3">
          SEATS ({seats.length})
        </h3>
        <div className="space-y-2">
          {seats.map((seat, idx) => (
            <div key={seat.seat_id} className="flex items-center justify-between p-3 bg-bg-primary rounded-xl">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-seat-gold/20 flex items-center justify-center">
                  <span className="text-xs font-bold text-seat-gold">
                    {seat.row}{seat.number}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-medium">
                    {seat.category} · Row {seat.row} · Seat {seat.number}
                  </p>
                  <p className="text-xs text-text-tertiary font-mono">
                    {tickets[idx]?.ticket_code ?? "Pending issuance"}
                  </p>
                </div>
              </div>
              <span className="text-sm font-bold text-accent-coral">
                ₹{Math.round(seat.price_minor / 100).toLocaleString("en-IN")}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-bg-surface border border-border-subtle rounded-2xl p-6 mb-6">
        <h3 className="font-semibold text-sm text-text-secondary mb-4">PAYMENT SUMMARY</h3>
        <div className="space-y-3 text-sm">
          <div className="flex justify-between">
            <span className="text-text-secondary">Subtotal ({seats.length} seats)</span>
            <span>₹{subtotalInr.toLocaleString("en-IN")}</span>
          </div>
          {discountInr > 0 && (
            <div className="flex justify-between text-success">
              <span>Promo ({booking.promo_code})</span>
              <span>-₹{discountInr.toLocaleString("en-IN")}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-text-secondary">Convenience Fee</span>
            <span>₹{feesInr.toLocaleString("en-IN")}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-text-secondary">GST (18%)</span>
            <span>₹{taxInr.toLocaleString("en-IN")}</span>
          </div>
          <div className="border-t border-border-subtle my-2" />
          <div className="flex justify-between text-lg font-bold">
            <span>Total</span>
            <span className="text-accent-coral">₹{totalInr.toLocaleString("en-IN")}</span>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <Button variant="secondary" fullWidth onClick={() => window.print()}>
          📥 Print / Download Ticket
        </Button>
        {booking.status === "PENDING_PAYMENT" && (
          <Link href={`/checkout/${booking.id}`} className="w-full">
            <Button fullWidth>Complete Payment →</Button>
          </Link>
        )}
      </div>
    </div>
  );
}

function BookingDetailSkeleton() {
  return (
    <div className="pt-24 px-4 max-w-3xl mx-auto pb-20 space-y-6">
      <Skeleton className="h-10 w-48" />
      <Skeleton className="h-64 w-full rounded-2xl" />
      <Skeleton className="h-96 w-full rounded-2xl" />
    </div>
  );
}

export default function BookingDetailPage() {
  return (
    <main className="min-h-screen bg-bg-primary">
      <Navbar />
      <Suspense fallback={<BookingDetailSkeleton />}>
        <BookingDetailContent />
      </Suspense>
    </main>
  );
}
