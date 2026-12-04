"use client";

import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { useFavoritesStore } from "@/stores/favoritesStore";
import { CATALOG_EVENTS } from "@/lib/catalog";

export default function FavouritesPage() {
  const { savedSlugs, toggleFavorite } = useFavoritesStore();
  const savedEvents = CATALOG_EVENTS.filter((e) => savedSlugs.includes(e.slug));

  return (
    <main className="min-h-screen bg-bg-primary">
      <Navbar />
      <div className="pt-24 pb-20 px-4 max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold font-[var(--font-display)]">
              Saved Events
            </h1>
            <p className="text-sm text-text-secondary mt-1">
              Events you bookmarked for quick 3D seat selection
            </p>
          </div>
          <Link href="/events">
            <Button variant="outline" size="sm">Browse Events</Button>
          </Link>
        </div>

        {savedEvents.length === 0 ? (
          <div className="bg-bg-surface border border-border-subtle rounded-2xl p-12 text-center">
            <div className="text-5xl mb-3">🤍</div>
            <h2 className="text-lg font-bold">No saved events yet</h2>
            <p className="text-sm text-text-secondary mt-1">
              Tap Save on any event page to bookmark it here.
            </p>
            <Link href="/events" className="inline-block mt-5">
              <Button>Discover Events →</Button>
            </Link>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-6">
            {savedEvents.map((ev) => (
              <div
                key={ev.slug}
                className="bg-bg-surface border border-border-subtle rounded-2xl overflow-hidden flex flex-col"
              >
                <div className="relative h-44">
                  <img src={ev.image} alt={ev.title} className="w-full h-full object-cover" />
                  <div className="absolute top-3 left-3">
                    <Badge variant="coral">{ev.category}</Badge>
                  </div>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <Link href={`/events/${ev.slug}`}>
                      <h3 className="font-bold font-[var(--font-display)] hover:text-accent-coral transition-colors">
                        {ev.title}
                      </h3>
                    </Link>
                    <p className="text-xs text-text-secondary mt-1">
                      {ev.venue}, {ev.city} · {ev.date}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-2">
                    <Link href={`/events/${ev.slug}`}>
                      <Button size="sm">View Event →</Button>
                    </Link>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => toggleFavorite(ev.slug)}
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
