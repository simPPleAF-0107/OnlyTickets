"use client";

import { useState } from "react";
import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Badge from "@/components/ui/Badge";

const TABS = ["Upcoming", "Past", "Cancelled"] as const;

const BOOKINGS = [
  { id: "bk-001", tab: "Upcoming", ref: "VENU-A3K9X7", event: "AR Rahman — Infinite Love Tour", venue: "Kalinga Stadium", date: "Dec 15, 2026", time: "7:00 PM", seats: "Gold F7, F8", status: "CONFIRMED", total: 8496 },
  { id: "bk-002", tab: "Upcoming", ref: "VENU-B8M2P4", event: "Pushpa 3: The Rampage", venue: "INOX Esplanade", date: "Dec 25, 2026", time: "9:30 PM", seats: "Silver H3", status: "CONFIRMED", total: 2360 },
  { id: "bk-003", tab: "Past", ref: "VENU-K1R4Z9", event: "Stand-up Gala Night", venue: "Rabindra Mandap", date: "Oct 12, 2026", time: "8:00 PM", seats: "Platinum B4", status: "COMPLETED", total: 5000 },
] as const;

export default function BookingsPage() {
  const [activeTab, setActiveTab] = useState<typeof TABS[number]>("Upcoming");
  const filteredBookings = BOOKINGS.filter((b) => b.tab === activeTab);

  return (
    <main className="min-h-screen bg-bg-primary">
      <Navbar />
      <div className="pt-24 pb-20 px-4">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-2xl sm:text-3xl font-bold font-[var(--font-display)]">My Bookings</h1>

          {/* Tabs */}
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

          {/* Booking list */}
          <div className="mt-8 space-y-4">
            {filteredBookings.length === 0 ? (
              <div className="bg-bg-surface border border-border-subtle rounded-2xl p-10 text-center text-text-secondary">
                <p className="font-medium">No {activeTab.toLowerCase()} bookings</p>
                <p className="text-sm text-text-tertiary mt-1">
                  Your {activeTab.toLowerCase()} tickets will appear here.
                </p>
              </div>
            ) : (
              filteredBookings.map((booking) => (
                <Link
                  key={booking.id}
                  href={`/account/bookings/${booking.id}`}
                  className="block bg-bg-surface border border-border-subtle rounded-2xl p-5 hover:border-border-default transition-all group"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <Badge variant={booking.status === "CONFIRMED" ? "success" : "blue"}>
                          {booking.status === "CONFIRMED" ? "Confirmed" : "Completed"}
                        </Badge>
                        <span className="text-xs text-text-tertiary font-mono">{booking.ref}</span>
                      </div>
                      <h3 className="font-bold font-[var(--font-display)] group-hover:text-accent-coral transition-colors">{booking.event}</h3>
                      <div className="mt-2 grid sm:grid-cols-3 gap-2 text-sm text-text-secondary">
                        <span className="flex items-center gap-1.5">📍 {booking.venue}</span>
                        <span className="flex items-center gap-1.5">📅 {booking.date}</span>
                        <span className="flex items-center gap-1.5">🕐 {booking.time}</span>
                      </div>
                      <p className="mt-2 text-sm text-text-tertiary">Seats: {booking.seats}</p>
                    </div>
                    <div className="text-right ml-4">
                      <p className="text-lg font-bold">₹{booking.total.toLocaleString("en-IN")}</p>
                      <p className="text-xs text-text-tertiary mt-1">View ticket →</p>
                    </div>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
