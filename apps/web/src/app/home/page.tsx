"use client";

import Link from "next/link";
import type { EventSummaryDTO } from "@venu/shared-types";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Skeleton from "@/components/ui/Skeleton";
import { useCityStore } from "@/stores/cityStore";
import { useEvents, useFeaturedEvents, useUpcomingEvents } from "@/hooks/useApi";
import { CATALOG_EVENTS } from "@/lib/catalog";

const CATEGORIES = [
  { name: "Movies", icon: "🎬", slug: "movies" },
  { name: "Sports", icon: "⚽", slug: "sports" },
  { name: "Theatre", icon: "🎭", slug: "theatre" },
  { name: "Concerts", icon: "🎵", slug: "concerts" },
  { name: "Events", icon: "🎪", slug: "events" },
];

function formatStartsDate(iso?: string | null): string {
  if (!iso) return "Upcoming";
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function EventCard({ event }: { event: EventSummaryDTO }) {
  const minInr = event.min_price_minor ? Math.round(event.min_price_minor / 100) : 800;
  return (
    <Link
      href={`/events/${event.slug}`}
      className="group bg-bg-surface rounded-2xl overflow-hidden border border-border-subtle hover:border-border-default transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-black/30"
    >
      <div className="relative aspect-[4/3] overflow-hidden">
        <img
          src={event.cover_image_url || "https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?w=800"}
          alt={event.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-bg-surface via-transparent to-transparent" />
        <div className="absolute top-3 left-3">
          <Badge variant="coral">{event.category_name || "Event"}</Badge>
        </div>
      </div>
      <div className="p-4">
        <h3 className="font-bold font-[var(--font-display)] group-hover:text-accent-coral transition-colors line-clamp-1">
          {event.title}
        </h3>
        <div className="mt-2 flex items-center gap-1.5 text-sm text-text-secondary">
          <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
          </svg>
          <span className="truncate">{event.venue_name || "VENU Cinema"}</span>
        </div>
        <div className="mt-1 flex items-center gap-1.5 text-sm text-text-tertiary">
          <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          {formatStartsDate(event.next_starts_at)}
        </div>
        <div className="mt-3 flex items-center justify-between">
          <span className="text-accent-coral font-bold text-sm">From ₹{minInr.toLocaleString("en-IN")}</span>
          <span className="text-xs text-text-tertiary bg-white/5 px-2.5 py-1 rounded-lg group-hover:bg-accent-coral/10 group-hover:text-accent-coral transition-colors">
            Book →
          </span>
        </div>
      </div>
    </Link>
  );
}

export default function HomePage() {
  const selectedCity = useCityStore((s) => s.selectedCity);
  const cityFilter = selectedCity?.slug;

  const { data: featuredList, isLoading: loadingFeatured } = useFeaturedEvents(cityFilter);
  const { data: liveData, isLoading: loadingLive } = useEvents({
    city_id: cityFilter,
    upcoming: false,
  });
  const { data: upcomingData } = useUpcomingEvents(cityFilter);

  const fallbackLive: EventSummaryDTO[] = CATALOG_EVENTS.map((c) => ({
    id: c.id,
    title: c.title,
    slug: c.slug,
    short_description: c.description,
    cover_image_url: c.image,
    status: "PUBLISHED",
    category_id: c.category,
    venue_id: null,
    age_limit: null,
    language: c.language,
    duration_minutes: null,
    min_price_minor: c.minPrice * 100,
    max_price_minor: 500000,
    currency: "INR",
    tags: c.tags,
    created_at: "2026-12-01T00:00:00Z",
    category_name: c.category,
    venue_name: `${c.venue}, ${c.city}`,
    next_starts_at: null,
    next_schedule_id: c.schedules[0]?.id ?? "demo",
  }));

  const liveEvents = liveData && liveData.length > 0 ? liveData : fallbackLive;
  const featured = (featuredList && featuredList[0]) || liveEvents[0];
  const upcomingList = upcomingData ?? [];

  return (
    <main className="min-h-screen bg-bg-primary">
      <Navbar />

      <div className="pt-20">
        {/* Featured Banner */}
        <section className="px-4 pt-6">
          <div className="max-w-7xl mx-auto">
            {loadingFeatured ? (
              <Skeleton className="h-[320px] sm:h-[400px] lg:h-[480px] w-full rounded-3xl" />
            ) : featured ? (
              <Link href={`/events/${featured.slug}`} className="block group">
                <div className="relative h-[320px] sm:h-[400px] lg:h-[480px] rounded-3xl overflow-hidden">
                  <img
                    src={featured.cover_image_url || "https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?w=1400"}
                    alt={featured.title}
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-1000"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-bg-primary via-bg-primary/40 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-10">
                    <Badge variant="coral" size="md">🔥 Featured</Badge>
                    <h2 className="mt-3 text-2xl sm:text-4xl lg:text-5xl font-extrabold font-[var(--font-display)] leading-tight">
                      {featured.title}
                    </h2>
                    <p className="mt-2 text-text-secondary">
                      {featured.venue_name || "VENU Cinema"} · {formatStartsDate(featured.next_starts_at)}
                    </p>
                    <div className="mt-4 flex items-center gap-4">
                      <span className="text-accent-coral font-bold text-lg">
                        From ₹{((featured.min_price_minor || 80000) / 100).toLocaleString("en-IN")}
                      </span>
                      <Button size="sm">Book Now →</Button>
                    </div>
                  </div>
                </div>
              </Link>
            ) : null}
          </div>
        </section>

        {/* Categories */}
        <section className="px-4 mt-12">
          <div className="max-w-7xl mx-auto">
            <div className="flex gap-3 overflow-x-auto pb-2">
              {CATEGORIES.map((cat) => (
                <Link
                  key={cat.slug}
                  href={`/${cat.slug}`}
                  className="flex-shrink-0 flex items-center gap-2 px-5 py-3 bg-bg-surface border border-border-subtle rounded-xl hover:border-border-default hover:bg-bg-elevated transition-all text-sm font-medium"
                >
                  <span>{cat.icon}</span>
                  <span>{cat.name}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Live Booking */}
        <section className="px-4 mt-14">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-end justify-between mb-6">
              <div>
                <Badge variant="success">● Live Booking</Badge>
                <h2 className="mt-2 text-2xl sm:text-3xl font-bold font-[var(--font-display)]">
                  Happening in {selectedCity?.name || "Bhubaneswar"}
                </h2>
              </div>
              <Link href="/events" className="text-sm text-accent-coral hover:text-accent-coral-hover font-medium transition-colors hidden sm:block">
                View all →
              </Link>
            </div>
            {loadingLive ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-72 w-full rounded-2xl" />
                ))}
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {liveEvents.map((event) => (
                  <EventCard key={event.id} event={event} />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Upcoming */}
        <section className="px-4 mt-16 pb-10">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-end justify-between mb-6">
              <div>
                <Badge variant="blue">Coming Soon</Badge>
                <h2 className="mt-2 text-2xl sm:text-3xl font-bold font-[var(--font-display)]">
                  Upcoming experiences
                </h2>
              </div>
              <Link href="/upcoming" className="text-sm text-accent-blue hover:text-accent-blue-hover font-medium transition-colors hidden sm:block">
                View all →
              </Link>
            </div>
            <div className="grid sm:grid-cols-3 gap-5">
              {upcomingList.map((event) => (
                <Link
                  key={event.id}
                  href={`/events/${event.slug}`}
                  className="group relative h-56 rounded-2xl overflow-hidden border border-border-subtle hover:border-border-default transition-all"
                >
                  <img
                    src={event.cover_image_url || "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600"}
                    alt={event.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-bg-primary via-bg-primary/50 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-5">
                    <Badge variant="blue" size="sm">{event.category_name || "Event"}</Badge>
                    <h3 className="mt-2 font-bold font-[var(--font-display)] group-hover:text-accent-blue transition-colors">
                      {event.title}
                    </h3>
                    <p className="text-sm text-text-tertiary mt-1">{formatStartsDate(event.next_starts_at)}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* 3D CTA */}
        <section className="px-4 py-16 bg-bg-surface">
          <div className="max-w-4xl mx-auto text-center">
            <span className="text-4xl">🏟️</span>
            <h2 className="mt-4 text-3xl font-bold font-[var(--font-display)]">
              See your view <span className="gradient-text">before you book</span>
            </h2>
            <p className="mt-3 text-text-secondary max-w-xl mx-auto">
              OnlyTickets&apos; 3D venue engine lets you explore the stage, stadium, or screen from your exact seat.
            </p>
            <Link href="/schedules/demo/venue">
              <Button size="lg" variant="secondary" className="mt-6">Try the 3D Experience →</Button>
            </Link>
          </div>
        </section>
      </div>

      <Footer />
    </main>
  );
}
