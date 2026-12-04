"use client";

import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Button from "@/components/ui/Button";

export default function AccountPage() {
  return (
    <main className="min-h-screen bg-bg-primary">
      <Navbar />
      <div className="pt-24 pb-20 px-4">
        <div className="max-w-4xl mx-auto">
          {/* Profile header */}
          <div className="bg-bg-surface border border-border-subtle rounded-2xl p-6 flex items-center gap-6">
            <div className="w-16 h-16 bg-gradient-to-br from-accent-coral to-accent-blue rounded-full flex items-center justify-center text-2xl font-bold font-[var(--font-display)]">
              P
            </div>
            <div className="flex-1">
              <h1 className="text-xl font-bold font-[var(--font-display)]">Prasiddh Chauhan</h1>
              <p className="text-sm text-text-secondary">prasiddh@example.com · +91 98765 43210</p>
              <p className="text-xs text-success mt-1">✓ Phone verified</p>
            </div>
            <Link href="/account/settings">
              <Button variant="outline" size="sm">Edit Profile</Button>
            </Link>
          </div>

          {/* Quick links */}
          <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { icon: "🎫", title: "My Bookings", desc: "View tickets & booking history", href: "/account/bookings", count: "2" },
              { icon: "❤️", title: "Favourites", desc: "Saved events", href: "/account/favourites", count: "5" },
              { icon: "🔔", title: "Notifications", desc: "Reminders & updates", href: "/account/notifications", count: "3" },
              { icon: "⚙️", title: "Settings", desc: "Profile & preferences", href: "/account/settings" },
              { icon: "🔒", title: "Security", desc: "Password & sessions", href: "/account/security" },
              { icon: "💬", title: "Support", desc: "Help & contact", href: "/account/support" },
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
                    {item.count && (
                      <span className="px-2 py-0.5 bg-accent-coral/15 text-accent-coral text-xs font-bold rounded-full">{item.count}</span>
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

          {/* Recent bookings preview */}
          <div className="mt-10">
            <h2 className="text-lg font-bold font-[var(--font-display)] mb-4">Recent Bookings</h2>
            <div className="space-y-3">
              {[
                { event: "AR Rahman — Infinite Love Tour", date: "Dec 15, 2026", ref: "VENU-A3K9X7", status: "Confirmed" },
                { event: "Pushpa 3: The Rampage", date: "Dec 25, 2026", ref: "VENU-B8M2P4", status: "Confirmed" },
              ].map((b) => (
                <div key={b.ref} className="flex items-center justify-between p-4 bg-bg-surface border border-border-subtle rounded-xl">
                  <div>
                    <p className="font-medium text-sm">{b.event}</p>
                    <p className="text-xs text-text-tertiary mt-0.5">{b.date} · {b.ref}</p>
                  </div>
                  <span className="text-xs text-success font-medium bg-success/10 px-2.5 py-1 rounded-lg">{b.status}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
