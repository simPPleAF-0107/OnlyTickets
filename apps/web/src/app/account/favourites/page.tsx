"use client";

import Link from "next/link";
import toast from "react-hot-toast";
import Navbar from "@/components/layout/Navbar";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Skeleton from "@/components/ui/Skeleton";
import { useFavoritesStore } from "@/stores/favoritesStore";
import { useAuthStore } from "@/stores/authStore";
import { useFavorites, useToggleFavorite } from "@/hooks/useApi";
import { CATALOG_EVENTS } from "@/lib/catalog";
import { getAccessToken } from "@/lib/api";

export default function FavouritesPage() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const hasToken = typeof window !== "undefined" && Boolean(getAccessToken()) && isAuthenticated;

  const { data: serverFavorites, isLoading } = useFavorites();
  const toggleMutation = useToggleFavorite();
  const { savedSlugs, toggleFavorite: toggleLocal } = useFavoritesStore();

  const items = hasToken
    ? (serverFavorites ?? []).map((f) => ({
        slug: f.slug,
        title: f.title,
        image: f.cover_image_url || "https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?w=600",
        subtitle: f.min_price_minor ? `From ₹${Math.round(f.min_price_minor / 100).toLocaleString("en-IN")}` : "Saved",
      }))
    : CATALOG_EVENTS.filter((e) => savedSlugs.includes(e.slug)).map((e) => ({
        slug: e.slug,
        title: e.title,
        image: e.image,
        subtitle: `${e.venue}, ${e.city} · ${e.date}`,
      }));

  const handleRemove = async (slug: string) => {
    if (hasToken) {
      await toggleMutation.mutateAsync({ slugOrId: slug, saved: true });
      toast.success("Removed from saved events");
      return;
    }
    toggleLocal(slug);
  };

  return (
    <main className="min-h-screen bg-bg-primary">
      <Navbar />
      <div className="pt-24 pb-20 px-4 max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold font-[var(--font-display)]">Saved Events</h1>
            <p className="text-sm text-text-secondary mt-1">
              Events you bookmarked for quick 3D seat selection
            </p>
          </div>
          <Link href="/events">
            <Button variant="outline" size="sm">Browse Events</Button>
          </Link>
        </div>

        {hasToken && isLoading ? (
          <Skeleton className="h-64 w-full rounded-2xl" />
        ) : items.length === 0 ? (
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
            {items.map((ev) => (
              <div
                key={ev.slug}
                className="bg-bg-surface border border-border-subtle rounded-2xl overflow-hidden flex flex-col"
              >
                <div className="relative h-44">
                  <img src={ev.image} alt={ev.title} className="w-full h-full object-cover" />
                  <div className="absolute top-3 left-3">
                    <Badge variant="coral">Saved</Badge>
                  </div>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <Link href={`/events/${ev.slug}`}>
                      <h3 className="font-bold font-[var(--font-display)] hover:text-accent-coral transition-colors">
                        {ev.title}
                      </h3>
                    </Link>
                    <p className="text-xs text-text-secondary mt-1">{ev.subtitle}</p>
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-2">
                    <Link href={`/events/${ev.slug}`}>
                      <Button size="sm">View Event →</Button>
                    </Link>
                    <Button size="sm" variant="ghost" onClick={() => handleRemove(ev.slug)}>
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
