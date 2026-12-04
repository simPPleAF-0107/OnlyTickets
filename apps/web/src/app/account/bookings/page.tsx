"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Skeleton from "@/components/ui/Skeleton";
import { useUserBookings } from "@/hooks/useApi";
import { getAccessToken } from "@/lib/api";

const TABS = ["Upcoming", "Past", "Cancelled"] as const;

export default function BookingsPage() {
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number]>("Upcoming");
  const [nowMs, setNowMs] = useState<number | null>(null);
  const [hasToken, setHasToken] = useState(false);

  useEffect(() => {
    setNowMs(Date.now());
    setHasToken(Boolean(getAccessToken()));
  }, []);

  const { data: bookings, isLoading } = useUserBookings();

  const filteredBookings = (bookings ?? []).filter((b) => {
    const isCancelled = ["CANCELLED", "EXPIRED", "PAYMENT_FAILED", "REFUNDED"].includes(b.status);
    if (activeTab === "Cancelled") return isCancelled;
    if (isCancelled) return false;
    if (nowMs === null) return activeTab === "Upcoming";
    const startsAt = b.schedule_starts_at ? new Date(b.schedule_starts_at).getTime() : nowMs + 1;
    return activeTab === "Past" ? startsAt < nowMs : startsAt >= nowMs;
  });

  return (
    <main className="min-h-screen bg-bg-primary">
      <Navbar />
      <div className="pt-24 pb-20 px-4">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-2xl sm:text-3xl font-bold font-[var(--font-display)]">My Bookings</h1>

          <div className="mt-6 flex gap-1 bg-bg-surface rounded-xl p-1 w-fit">
            {TABS.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-5 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  activeTab === tab
                    ? "bg-accent-coral text-white shadow-lg shadow-accent-coral/20"
                    : "text-text-secondary hover:text-text-primary"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="mt-8 space-y-4">
            {!hasToken ? (
              <div className="bg-bg-surface border border-border-subtle rounded-2xl p-10 text-center">
                <p className="font-medium">Sign in to view your bookings</p>
                <Link href="/auth/login" className="inline-block mt-4">
                  <Button>Sign In →</Button>
                </Link>
              </div>
            ) : isLoading ? (
              <Skeleton className="h-32 w-full rounded-2xl" />
            ) : filteredBookings.length === 0 ? (
              <div className="bg-bg-surface border border-border-subtle rounded-2xl p-10 text-center text-text-secondary">
                <p className="font-medium">No {activeTab.toLowerCase()} bookings</p>
                <p className="text-sm text-text-tertiary mt-1">
                  Your {activeTab.toLowerCase()} tickets will appear here.
                </p>
              </div>
            ) : (
              filteredBookings.map((booking) => {
                const seatSummary = (booking.seats ?? [])
                  .map((s) => `${s.section} ${s.row}${s.number}`)
                  .join(", ");
                const totalInr = Math.round(booking.total_minor / 100);
                const startsLabel = booking.schedule_starts_at
                  ? new Date(booking.schedule_starts_at).toLocaleString("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })
                  : "Scheduled";

                return (
                  <Link
                    key={booking.id}
                    href={`/account/bookings/${booking.id}`}
                    className="block bg-bg-surface border border-border-subtle rounded-2xl p-5 hover:border-border-default transition-all group"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <Badge
                            variant={
                              booking.status === "CONFIRMED"
                                ? "success"
                                : booking.status === "PENDING_PAYMENT"
                                  ? "warning"
                                  : "error"
                            }
                          >
                            {booking.status}
                          </Badge>
                          <span className="text-xs text-text-tertiary font-mono">
                            {booking.booking_reference}
                          </span>
                        </div>
                        <h3 className="font-bold font-[var(--font-display)] group-hover:text-accent-coral transition-colors">
                          {booking.event_title || "Event Booking"}
                        </h3>
                        <div className="mt-2 flex flex-wrap gap-4 text-sm text-text-secondary">
                          <span>📍 {booking.venue_name || "VENU Cinema"}</span>
                          <span>📅 {startsLabel}</span>
                        </div>
                        <p className="mt-2 text-sm text-text-tertiary">
                          Seats: {seatSummary || `${booking.seat_count} seat(s)`}
                        </p>
                      </div>
                      <div className="text-right ml-4">
                        <p className="text-lg font-bold">₹{totalInr.toLocaleString("en-IN")}</p>
                        <p className="text-xs text-text-tertiary mt-1">View ticket →</p>
                      </div>
                    </div>
                  </Link>
                );
              })
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
