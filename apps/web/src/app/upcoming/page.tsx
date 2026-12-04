"use client";

import { useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Skeleton from "@/components/ui/Skeleton";
import { useCityStore } from "@/stores/cityStore";
import { useUpcomingEvents } from "@/hooks/useApi";

export default function UpcomingPage() {
  const [remindedIds, setRemindedIds] = useState<string[]>([]);
  const selectedCity = useCityStore((s) => s.selectedCity);
  const { data: upcomingEvents, isLoading } = useUpcomingEvents(selectedCity?.slug);

  const toggleReminder = (id: string, title: string) => {
    setRemindedIds((prev) => {
      if (prev.includes(id)) {
        toast("Reminder removed", { icon: "🔕" });
        return prev.filter((item) => item !== id);
      }
      toast.success(`We'll notify you when bookings open for ${title}`);
      return [...prev, id];
    });
  };

  const list = upcomingEvents ?? [];

  return (
    <main className="min-h-screen bg-bg-primary">
      <Navbar />

      <section className="pt-24 pb-10 px-4 max-w-7xl mx-auto">
        <Badge variant="blue" size="md">Coming Soon</Badge>
        <h1 className="mt-4 text-4xl md:text-5xl font-bold font-[var(--font-display)]">
          Upcoming <span className="gradient-text">Experiences</span>
        </h1>
        <p className="text-text-secondary mt-3 text-lg max-w-2xl">
          Preview upcoming blockbusters, stadium tours, and theatre premieres before ticket sales go live.
        </p>
      </section>

      <section className="px-4 max-w-7xl mx-auto pb-20">
        {isLoading ? (
          <div className="grid md:grid-cols-2 gap-6">
            {[1, 2].map((i) => (
              <Skeleton key={i} className="h-80 w-full rounded-2xl" />
            ))}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {list.map((ev) => {
              const reminded = remindedIds.includes(ev.id);
              const priceInr = ev.min_price_minor ? Math.round(ev.min_price_minor / 100) : 800;
              const opensLabel = ev.booking_opens_at
                ? `Opens ${new Date(ev.booking_opens_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}`
                : "Opening soon";
              const dateLabel = ev.next_starts_at
                ? new Date(ev.next_starts_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
                : "TBA";

              return (
                <div
                  key={ev.id}
                  className="bg-bg-surface border border-border-subtle rounded-2xl overflow-hidden hover:border-border-default transition-all"
                >
                  <div className="relative h-56 overflow-hidden">
                    <img
                      src={ev.cover_image_url || "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=900"}
                      alt={ev.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-bg-surface via-bg-surface/30 to-transparent" />
                    <div className="absolute top-4 left-4">
                      <Badge variant="blue">{ev.category_name || "Event"}</Badge>
                    </div>
                  </div>

                  <div className="p-6">
                    <p className="text-xs font-semibold text-accent-blue">{opensLabel}</p>
                    <Link href={`/events/${ev.slug}`}>
                      <h2 className="mt-1.5 text-xl font-bold font-[var(--font-display)] hover:text-accent-coral transition-colors">
                        {ev.title}
                      </h2>
                    </Link>
                    <p className="text-sm text-text-secondary mt-2">
                      {ev.venue_name || "VENU Cinema"} · {dateLabel}
                    </p>
                    <div className="mt-5 flex items-center justify-between gap-3">
                      <span className="font-bold text-accent-coral">From ₹{priceInr.toLocaleString("en-IN")}</span>
                      <div className="flex gap-2">
                        <Link href={`/events/${ev.slug}`}>
                          <Button size="sm" variant="outline">Details</Button>
                        </Link>
                        <Button
                          size="sm"
                          variant={reminded ? "secondary" : "primary"}
                          onClick={() => toggleReminder(ev.id, ev.title)}
                        >
                          {reminded ? "🔔 Reminder Set" : "Notify Me"}
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <Footer />
    </main>
  );
}
