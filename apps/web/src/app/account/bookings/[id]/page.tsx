"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Skeleton from "@/components/ui/Skeleton";

function BookingDetailContent() {
  const params = useParams();
  const bookingId = params.id as string;

  // Demo booking data — will be fetched from API
  const booking = {
    id: bookingId,
    reference: "VENU-A3K9X7",
    status: "CONFIRMED",
    event: {
      title: "AR Rahman — Jai Ho World Tour",
      cover: "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=600",
    },
    venue: "VENU Cinema — Bhubaneswar",
    date: "Dec 22, 2026",
    time: "7:00 PM",
    seats: [
      { id: "1", section: "Gold", row: "E", number: "7", price: 3500 },
      { id: "2", section: "Gold", row: "E", number: "8", price: 3500 },
    ],
    subtotal: 7000,
    convenienceFee: 245,
    gst: 1304,
    total: 8549,
    confirmedAt: "Nov 20, 2026 · 3:42 PM",
  };

  const statusColors: Record<string, "success" | "warning" | "error" | "default"> = {
    CONFIRMED: "success",
    PENDING_PAYMENT: "warning",
    CANCELLED: "error",
    EXPIRED: "error",
  };

  return (
    <div className="pt-24 px-4 max-w-3xl mx-auto pb-20">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <p className="text-text-tertiary text-sm mb-1">Booking Reference</p>
          <h1 className="text-3xl font-bold font-[var(--font-display)]">{booking.reference}</h1>
        </div>
        <Badge variant={statusColors[booking.status] || "default"}>
          {booking.status}
        </Badge>
      </div>

      {/* Event Card */}
      <div className="bg-bg-surface border border-border-subtle rounded-2xl overflow-hidden mb-6">
        <div className="relative h-48 cinematic-overlay">
          <img
            src={booking.event.cover}
            alt={booking.event.title}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="p-6">
          <h2 className="text-xl font-bold font-[var(--font-display)]">{booking.event.title}</h2>
          <div className="mt-3 grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-text-tertiary">Venue</p>
              <p className="font-medium">{booking.venue}</p>
            </div>
            <div>
              <p className="text-text-tertiary">Date & Time</p>
              <p className="font-medium">{booking.date} · {booking.time}</p>
            </div>
          </div>
        </div>
      </div>

      {/* QR Code Ticket */}
      <div className="bg-bg-surface border border-border-subtle rounded-2xl p-6 mb-6">
        <h3 className="font-semibold text-sm text-text-secondary mb-4">YOUR TICKET</h3>

        <div className="flex flex-col items-center py-6">
          <div className="w-48 h-48 bg-white rounded-2xl flex items-center justify-center mb-4">
            <div className="text-center">
              <div className="text-6xl mb-2">📱</div>
              <p className="text-xs text-gray-500 font-medium">QR Code</p>
              <p className="text-[10px] text-gray-400">{booking.reference}</p>
            </div>
          </div>
          <p className="text-xs text-text-tertiary text-center max-w-xs">
            Show this QR code at the venue entrance. Each seat has a unique ticket that will be scanned individually.
          </p>
        </div>

        <div className="border-t border-dashed border-border-default my-4" />

        <h3 className="font-semibold text-sm text-text-secondary mb-3">
          SEATS ({booking.seats.length})
        </h3>
        <div className="space-y-2">
          {booking.seats.map((seat) => (
            <div
              key={seat.id}
              className="flex items-center justify-between p-3 bg-bg-primary rounded-xl"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-seat-gold/20 flex items-center justify-center">
                  <span className="text-xs font-bold text-seat-gold">
                    {seat.row}{seat.number}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-medium">{seat.section} · Row {seat.row} · Seat {seat.number}</p>
                  <p className="text-xs text-text-tertiary">Individual entry ticket</p>
                </div>
              </div>
              <span className="text-sm font-bold text-accent-coral">
                ₹{seat.price.toLocaleString("en-IN")}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Payment Summary */}
      <div className="bg-bg-surface border border-border-subtle rounded-2xl p-6 mb-6">
        <h3 className="font-semibold text-sm text-text-secondary mb-4">PAYMENT SUMMARY</h3>
        <div className="space-y-3 text-sm">
          <div className="flex justify-between">
            <span className="text-text-secondary">Subtotal ({booking.seats.length} seats)</span>
            <span>₹{booking.subtotal.toLocaleString("en-IN")}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-text-secondary">Convenience Fee</span>
            <span>₹{booking.convenienceFee.toLocaleString("en-IN")}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-text-secondary">GST (18%)</span>
            <span>₹{booking.gst.toLocaleString("en-IN")}</span>
          </div>
          <div className="border-t border-border-subtle my-2" />
          <div className="flex justify-between text-lg font-bold">
            <span>Total Paid</span>
            <span className="text-accent-coral">₹{booking.total.toLocaleString("en-IN")}</span>
          </div>
        </div>
        <p className="text-xs text-text-tertiary mt-3">
          Paid on {booking.confirmedAt} · UPI
        </p>
      </div>

      {/* Actions */}
      <div className="flex flex-col sm:flex-row gap-3">
        <Button variant="secondary" fullWidth>
          📥 Download Ticket
        </Button>
        <Button variant="outline" fullWidth>
          📤 Share Booking
        </Button>
        <Button variant="outline" fullWidth className="text-error border-error/30 hover:bg-error/10">
          Cancel Booking
        </Button>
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
