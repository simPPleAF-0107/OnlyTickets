"use client";

import { useState } from "react";
import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Card, { CardImage, CardContent } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import Skeleton from "@/components/ui/Skeleton";
import { CATEGORIES } from "@/lib/constants";
import { useCityStore } from "@/stores/cityStore";
import { useEvents } from "@/hooks/useApi";

export default function EventsPage() {
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"date" | "price" | "name">("date");
  const selectedCity = useCityStore((s) => s.selectedCity);

  const { data: events, isLoading } = useEvents({
    category: activeCategory === "all" ? undefined : activeCategory,
    sort: sortBy,
    city_id: selectedCity?.slug,
  });

  const list = events ?? [];

  return (
    <main className="min-h-screen bg-bg-primary">
      <Navbar />

      <section className="pt-24 pb-10 px-4 max-w-7xl mx-auto">
        <h1 className="text-4xl md:text-5xl font-bold font-[var(--font-display)]">
          All <span className="gradient-text">Events</span>
        </h1>
        <p className="text-text-secondary mt-3 text-lg max-w-xl">
          Discover live events, movies, concerts, and more in {selectedCity?.name || "your city"}.
        </p>
      </section>

      <section className="px-4 max-w-7xl mx-auto mb-8">
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setActiveCategory("all")}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
              activeCategory === "all"
                ? "bg-accent-coral text-white"
                : "bg-bg-elevated text-text-secondary hover:text-text-primary"
            }`}
          >
            All
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                activeCategory === cat.id
                  ? "bg-accent-coral text-white"
                  : "bg-bg-elevated text-text-secondary hover:text-text-primary"
              }`}
            >
              {cat.icon} {cat.label}
            </button>
          ))}

          <div className="ml-auto">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "date" | "price" | "name")}
              className="bg-bg-elevated border border-border-subtle rounded-xl px-4 py-2 text-sm text-text-secondary focus:outline-none focus:border-accent-coral"
            >
              <option value="date">Sort by Date</option>
              <option value="price">Sort by Price</option>
              <option value="name">Sort by Name</option>
            </select>
          </div>
        </div>
      </section>

      <section className="px-4 max-w-7xl mx-auto pb-20">
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-72 w-full rounded-2xl" />
            ))}
          </div>
        ) : list.length === 0 ? (
          <div className="text-center py-20 text-text-tertiary">
            <p className="text-6xl mb-4">🎭</p>
            <p className="text-xl font-medium">No events found</p>
            <p className="text-sm mt-2">Try a different category or check back later.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {list.map((event) => {
              const catSlug = event.category_slug || "events";
              const priceInr = event.min_price_minor ? Math.round(event.min_price_minor / 100) : 800;
              const dateLabel = event.next_starts_at
                ? new Date(event.next_starts_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
                : "Upcoming";

              return (
                <Link key={event.id} href={`/events/${event.slug}`} className="group">
                  <Card className="h-full" hover>
                    <CardImage
                      src={event.cover_image_url || "https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?w=600"}
                      alt={event.title}
                      className="aspect-[16/10]"
                    />
                    <CardContent>
                      <div className="flex items-center gap-2 mb-2">
                        <Badge
                          variant={
                            catSlug === "movies"
                              ? "coral"
                              : catSlug === "concerts"
                                ? "blue"
                                : catSlug === "sports"
                                  ? "success"
                                  : "default"
                          }
                        >
                          {event.category_name || "Event"}
                        </Badge>
                      </div>
                      <h3 className="font-semibold font-[var(--font-display)] text-sm group-hover:text-accent-coral transition-colors line-clamp-2">
                        {event.title}
                      </h3>
                      <p className="text-xs text-text-tertiary mt-1.5">
                        {event.venue_name || "VENU Cinema"} · {dateLabel}
                      </p>
                      <div className="flex items-center justify-between mt-3">
                        <span className="text-accent-coral font-bold text-sm">
                          ₹{priceInr.toLocaleString("en-IN")}+
                        </span>
                        <div className="flex gap-1">
                          {(event.tags || []).slice(0, 2).map((tag) => (
                            <span key={tag} className="text-xs text-text-tertiary bg-bg-primary px-2 py-0.5 rounded-full">
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <Footer />
    </main>
  );
}
