"use client";

import { useState } from "react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Card from "@/components/ui/Card";
import { CardImage, CardContent } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import { CATEGORIES } from "@/lib/constants";

// Demo events data
const DEMO_EVENTS = [
  {
    id: "1", slug: "pushpa-3-the-rampage", title: "Pushpa 3: The Rampage", category: "movies",
    cover: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=600",
    venue: "VENU Cinema", date: "Dec 18, 2026", price: "₹800", tags: ["Action", "Blockbuster"],
  },
  {
    id: "2", slug: "india-vs-australia-odi-2027", title: "India vs Australia — ODI Series 2027", category: "sports",
    cover: "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=600",
    venue: "Kalinga Stadium", date: "Dec 25, 2026", price: "₹2,000", tags: ["Cricket", "Live"],
  },
  {
    id: "3", slug: "hamlet-royal-shakespeare-bbsr", title: "Hamlet — Royal Shakespeare Company", category: "theatre",
    cover: "https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?w=600",
    venue: "Rabindra Mandap", date: "Dec 29, 2026", price: "₹800", tags: ["Classic", "Drama"],
  },
  {
    id: "4", slug: "ar-rahman-jai-ho-tour-bbsr", title: "AR Rahman — Jai Ho World Tour", category: "concerts",
    cover: "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=600",
    venue: "IDCO Exhibition Ground", date: "Dec 22, 2026", price: "₹2,000", tags: ["Live Music", "World Tour"],
  },
  {
    id: "5", slug: "tedx-bhubaneswar-2027", title: "TEDx Bhubaneswar 2027", category: "events",
    cover: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=600",
    venue: "KIIT Convention Centre", date: "Jan 6, 2027", price: "₹800", tags: ["Conference", "Innovation"],
  },
  {
    id: "6", slug: "dune-part-three", title: "Dune: Part Three", category: "movies",
    cover: "https://images.unsplash.com/photo-1534809027769-b00d750a6bac?w=600",
    venue: "VENU Cinema", date: "Jan 10, 2027", price: "₹800", tags: ["Sci-Fi", "IMAX"],
  },
  {
    id: "7", slug: "isl-odisha-fc-vs-mumbai", title: "ISL: Odisha FC vs Mumbai City FC", category: "sports",
    cover: "https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=600",
    venue: "Kalinga Stadium", date: "Jan 3, 2027", price: "₹500", tags: ["Football", "ISL"],
  },
  {
    id: "8", slug: "zakir-khan-live-bbsr", title: "Zakir Khan — Tathastu Tour", category: "events",
    cover: "https://images.unsplash.com/photo-1585699324551-f6c309eedeca?w=600",
    venue: "VENU Cinema", date: "Jan 15, 2027", price: "₹800", tags: ["Stand-up", "Comedy"],
  },
];

export default function EventsPage() {
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("date");

  const filteredEvents = (activeCategory === "all"
    ? [...DEMO_EVENTS]
    : DEMO_EVENTS.filter((e) => e.category === activeCategory)
  ).sort((a, b) => {
    if (sortBy === "price") {
      const pa = Number(a.price.replace(/[^\d]/g, ""));
      const pb = Number(b.price.replace(/[^\d]/g, ""));
      return pa - pb;
    }
    if (sortBy === "name") {
      return a.title.localeCompare(b.title);
    }
    return new Date(a.date).getTime() - new Date(b.date).getTime();
  });

  return (
    <main className="min-h-screen bg-bg-primary">
      <Navbar />

      {/* Hero */}
      <section className="pt-24 pb-10 px-4 max-w-7xl mx-auto">
        <h1 className="text-4xl md:text-5xl font-bold font-[var(--font-display)]">
          All <span className="gradient-text">Events</span>
        </h1>
        <p className="text-text-secondary mt-3 text-lg max-w-xl">
          Discover live events, movies, concerts, and more in your city.
        </p>
      </section>

      {/* Filters bar */}
      <section className="px-4 max-w-7xl mx-auto mb-8">
        <div className="flex flex-wrap items-center gap-3">
          {/* Category pills */}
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

          {/* Sort */}
          <div className="ml-auto">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-bg-elevated border border-border-subtle rounded-xl px-4 py-2 text-sm text-text-secondary focus:outline-none focus:border-accent-coral"
            >
              <option value="date">Sort by Date</option>
              <option value="price">Sort by Price</option>
              <option value="name">Sort by Name</option>
            </select>
          </div>
        </div>
      </section>

      {/* Events grid */}
      <section className="px-4 max-w-7xl mx-auto pb-20">
        {filteredEvents.length === 0 ? (
          <div className="text-center py-20 text-text-tertiary">
            <p className="text-6xl mb-4">🎭</p>
            <p className="text-xl font-medium">No events found</p>
            <p className="text-sm mt-2">Try a different category or check back later.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredEvents.map((event) => (
              <a key={event.id} href={`/events/${event.slug}`} className="group">
                <Card className="h-full">
                  <CardImage
                    src={event.cover}
                    alt={event.title}
                    className="aspect-[16/10]"
                  />
                  <CardContent>
                    <div className="flex items-center gap-2 mb-2">
                      <Badge variant={
                        event.category === "movies" ? "coral"
                          : event.category === "concerts" ? "blue"
                            : event.category === "sports" ? "success"
                              : "default"
                      }>
                        {CATEGORIES.find((c) => c.id === event.category)?.icon}{" "}
                        {CATEGORIES.find((c) => c.id === event.category)?.label}
                      </Badge>
                    </div>
                    <h3 className="font-semibold font-[var(--font-display)] text-sm group-hover:text-accent-coral transition-colors line-clamp-2">
                      {event.title}
                    </h3>
                    <p className="text-xs text-text-tertiary mt-1.5">
                      {event.venue} · {event.date}
                    </p>
                    <div className="flex items-center justify-between mt-3">
                      <span className="text-accent-coral font-bold text-sm">{event.price}+</span>
                      <div className="flex gap-1">
                        {event.tags.slice(0, 2).map((tag) => (
                          <span key={tag} className="text-xs text-text-tertiary bg-bg-primary px-2 py-0.5 rounded-full">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </a>
            ))}
          </div>
        )}
      </section>

      <Footer />
    </main>
  );
}
