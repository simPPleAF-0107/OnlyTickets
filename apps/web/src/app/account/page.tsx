"use client";

import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Button from "@/components/ui/Button";
import { useAuth } from "@/hooks/useAuth";
import { useFavorites, useUserBookings } from "@/hooks/useApi";

export default function AccountPage() {
  const { user, isAuthenticated, isPhoneVerified, logout } = useAuth();
  const { data: bookings } = useUserBookings();
  const { data: favorites } = useFavorites();

  const recentBookings = (bookings ?? []).slice(0, 3);
  const displayName = user?.name || "OnlyTickets Guest";
  const displayInitial = displayName.charAt(0).toUpperCase();

  return (
    <main className="min-h-screen bg-bg-primary">
      <Navbar />
      <div className="pt-24 pb-20 px-4">
        <div className="max-w-4xl mx-auto">
          {/* Profile header */}
          <div className="bg-bg-surface border border-border-subtle rounded-2xl p-6 flex flex-wrap items-center gap-6">
            <div className="w-16 h-16 bg-gradient-to-br from-accent-coral to-accent-blue rounded-full flex items-center justify-center text-2xl font-bold font-[var(--font-display)]">
              {displayInitial}
            </div>
            <div className="flex-1 min-w-[200px]">
              <h1 className="text-xl font-bold font-[var(--font-display)]">{displayName}</h1>
              <p className="text-sm text-text-secondary">
                {user?.email || "Not signed in"} {user?.phone ? `· ${user.phone}` : ""}
              </p>
              <p className={`text-xs mt-1 ${isPhoneVerified ? "text-success" : "text-warning"}`}>
                {isPhoneVerified ? "✓ Phone verified" : "⚠ Phone verification pending"}
              </p>
            </div>
            <div className="flex gap-2">
              {isAuthenticated ? (
                <>
                  <Link href="/account/settings">
                    <Button variant="outline" size="sm">Edit Profile</Button>
                  </Link>
                  <Button variant="ghost" size="sm" onClick={logout}>Sign Out</Button>
                </>
              ) : (
                <Link href="/auth/login">
                  <Button size="sm">Sign In</Button>
                </Link>
              )}
            </div>
          </div>

          {/* Quick links */}
          <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { icon: "🎫", title: "My Bookings", desc: "View QR tickets & history", href: "/account/bookings", count: bookings ? String(bookings.length) : undefined },
              { icon: "❤️", title: "Favourites", desc: "Saved events", href: "/account/favourites", count: favorites ? String(favorites.length) : undefined },
              { icon: "⚙️", title: "Settings", desc: "Profile & preferences", href: "/account/settings" },
            ].map((item) => (
              <Link
                key={item.title}
                href={item.href}
                className="group flex items-start gap-4 p-5 bg-bg-surface border border-border-subtle rounded-2xl hover:border-border-default hover:-translate-y-0.5 transition-all"
              >
                <span className="text-2xl">{item.icon}</span>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold group-hover:text-accent-coral transition-colors">{item.title}</h3>
                    {item.count !== undefined && (
                      <span className="px-2 py-0.5 bg-accent-coral/15 text-accent-coral text-xs font-bold rounded-full">
                        {item.count}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-text-tertiary mt-0.5">{item.desc}</p>
                </div>
                <svg className="w-4 h-4 text-text-tertiary group-hover:text-text-secondary transition-colors mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            ))}
          </div>

          {/* Recent bookings */}
          <div className="mt-10">
            <h2 className="text-lg font-bold font-[var(--font-display)] mb-4">Recent Bookings</h2>
            {recentBookings.length === 0 ? (
              <div className="p-6 bg-bg-surface border border-border-subtle rounded-xl text-sm text-text-secondary flex items-center justify-between">
                <span>{isAuthenticated ? "No bookings yet." : "Sign in to view your bookings."}</span>
                <Link href={isAuthenticated ? "/events" : "/auth/login"}>
                  <Button size="sm">{isAuthenticated ? "Browse Events" : "Sign In"}</Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {recentBookings.map((b) => (
                  <Link
                    key={b.id}
                    href={`/account/bookings/${b.id}`}
                    className="flex items-center justify-between p-4 bg-bg-surface border border-border-subtle rounded-xl hover:border-border-default transition-colors"
                  >
                    <div>
                      <p className="font-medium text-sm">{b.event_title || "Event Booking"}</p>
                      <p className="text-xs text-text-tertiary mt-0.5">
                        {b.booking_reference} · {b.seat_count} seat{b.seat_count > 1 ? "s" : ""}
                      </p>
                    </div>
                    <span className="text-xs text-success font-medium bg-success/10 px-2.5 py-1 rounded-lg">
                      {b.status}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
