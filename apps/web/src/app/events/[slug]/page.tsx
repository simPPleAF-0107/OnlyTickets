"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Skeleton from "@/components/ui/Skeleton";
import { findEventBySlugOrId } from "@/lib/catalog";
import { useFavoritesStore } from "@/stores/favoritesStore";
import { useAuthStore } from "@/stores/authStore";
import {
  useEventDetail,
  useEventSchedules,
  useFavorites,
  useToggleFavorite,
} from "@/hooks/useApi";
import { getAccessToken } from "@/lib/api";

function EventDetailContent() {
  const params = useParams();
  const slug = (params?.slug as string) || "ar-rahman-live";

  const { data: apiEvent, isLoading } = useEventDetail(slug);
  const { data: apiSchedules } = useEventSchedules(apiEvent?.id ?? slug);
  const { data: serverFavs } = useFavorites();
  const toggleFavMutation = useToggleFavorite();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const { isSaved: isLocalSaved, toggleFavorite: toggleLocal } = useFavoritesStore();

  const fallback = useMemo(() => findEventBySlugOrId(slug), [slug]);
  const hasToken = typeof window !== "undefined" && Boolean(getAccessToken()) && isAuthenticated;

  const eventSlug = apiEvent?.slug ?? fallback.slug;
  const saved = hasToken
    ? Boolean(serverFavs?.some((f) => f.slug === eventSlug || f.event_id === apiEvent?.id))
    : isLocalSaved(eventSlug);

  if (isLoading && !apiEvent) {
    return (
      <div className="pt-24 max-w-6xl mx-auto px-4 pb-20 space-y-6">
        <Skeleton className="h-[45vh] w-full rounded-3xl" />
        <Skeleton className="h-12 w-2/3" />
      </div>
    );
  }

  const title = apiEvent?.title ?? fallback.title;
  const category = apiEvent?.category_name ?? fallback.category;
  const venueLabel = apiEvent?.venue_name
    ? `${apiEvent.venue_name}${apiEvent.city_name ? `, ${apiEvent.city_name}` : ""}`
    : `${fallback.venue}, ${fallback.city}`;
  const coverImage = apiEvent?.cover_image_url ?? fallback.image;
  const description = apiEvent?.description ?? fallback.description;
  const language = apiEvent?.language ?? fallback.language;
  const ageLimit = apiEvent?.age_limit ? `${apiEvent.age_limit}+` : fallback.ageLimit;
  const duration = apiEvent?.duration_minutes
    ? `${Math.floor(apiEvent.duration_minutes / 60)}h ${apiEvent.duration_minutes % 60}m`
    : fallback.duration;
  const minInr = apiEvent?.min_price_minor ? Math.round(apiEvent.min_price_minor / 100) : fallback.minPrice;
  const maxInr = apiEvent?.max_price_minor ? Math.round(apiEvent.max_price_minor / 100) : 5000;
  const priceRange = `₹${minInr.toLocaleString("en-IN")} — ₹${maxInr.toLocaleString("en-IN")}`;
  const tags = (apiEvent?.tags as string[] | null) ?? fallback.tags;

  const [nowMs, setNowMs] = useState<number | null>(null);
  useEffect(() => {
    setNowMs(Date.now());
  }, []);

  const schedules =
    apiSchedules && apiSchedules.length > 0
      ? apiSchedules.map((s) => {
          const dt = new Date(s.starts_at);
          const opensMs = s.booking_opens_at ? new Date(s.booking_opens_at).getTime() : null;
          const isOpen = opensMs === null || nowMs === null || opensMs <= nowMs;
          return {
            id: s.id,
            dayNum: dt.toLocaleDateString("en-IN", { day: "2-digit" }),
            monthShort: dt.toLocaleDateString("en-IN", { month: "short" }),
            date: dt.toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" }),
            time: dt.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true }),
            status: isOpen ? ("LIVE" as const) : ("COMING_SOON" as const),
          };
        })
      : fallback.schedules.map((s) => ({
          id: s.id,
          dayNum: s.date.split(", ")[0].split(" ")[1] || "15",
          monthShort: s.date.split(", ")[0].split(" ")[0] || "Dec",
          date: s.date,
          time: s.time,
          status: s.status,
        }));

  const primaryLiveSchedule = schedules.find((s) => s.status === "LIVE") ?? schedules[0];

  const handleSave = async () => {
    if (hasToken) {
      try {
        await toggleFavMutation.mutateAsync({ slugOrId: eventSlug, saved });
        toast.success(!saved ? `Saved "${title}"` : "Removed from saved events");
      } catch {
        toast.error("Could not update favourites");
      }
      return;
    }
    const nowSaved = toggleLocal(eventSlug);
    toast.success(nowSaved ? `Saved "${title}"` : "Removed from saved events");
  };

  const handleShare = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        toast.success("Event link copied to clipboard");
      }
    } catch {
      toast.success("Share link ready");
    }
  };

  return (
    <>
      <div className="relative h-[50vh] sm:h-[60vh] overflow-hidden">
        <img src={coverImage} alt={title} className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-bg-primary via-bg-primary/60 to-bg-primary/20" />
      </div>

      <div className="relative -mt-32 z-10 max-w-6xl mx-auto px-4 pb-20">
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <Badge variant="coral" size="md">{category}</Badge>
            <h1 className="mt-4 text-3xl sm:text-4xl lg:text-5xl font-extrabold font-[var(--font-display)] leading-tight">
              {title}
            </h1>

            <div className="mt-6 grid sm:grid-cols-2 gap-4">
              {[
                { icon: "📍", label: "Venue", value: venueLabel },
                { icon: "📅", label: "Date", value: primaryLiveSchedule?.date ?? fallback.date },
                { icon: "🕖", label: "Time", value: primaryLiveSchedule?.time ?? fallback.time },
                { icon: "⏱️", label: "Duration", value: duration },
                { icon: "🗣️", label: "Language", value: language },
                { icon: "👤", label: "Age", value: ageLimit },
              ].map((item) => (
                <div key={item.label} className="flex items-center gap-3 p-3 bg-bg-surface rounded-xl border border-border-subtle">
                  <span className="text-lg">{item.icon}</span>
                  <div>
                    <p className="text-xs text-text-tertiary">{item.label}</p>
                    <p className="text-sm font-medium">{item.value}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-8">
              <h2 className="text-xl font-bold font-[var(--font-display)] mb-4">About this event</h2>
              <div className="prose prose-invert prose-sm max-w-none text-text-secondary leading-relaxed whitespace-pre-line">
                {description}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              {tags.map((tag) => (
                <span key={tag} className="px-3 py-1.5 bg-white/5 border border-border-subtle rounded-lg text-xs text-text-tertiary">
                  {tag}
                </span>
              ))}
            </div>

            <div className="mt-10">
              <h2 className="text-xl font-bold font-[var(--font-display)] mb-4">Available Dates</h2>
              <div className="space-y-3">
                {schedules.map((sched) => (
                  <div key={sched.id} className="flex items-center justify-between p-4 bg-bg-surface border border-border-subtle rounded-xl hover:border-border-default transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="text-center">
                        <p className="text-sm font-bold">{sched.dayNum}</p>
                        <p className="text-xs text-text-tertiary">{sched.monthShort}</p>
                      </div>
                      <div className="w-px h-10 bg-border-subtle" />
                      <div>
                        <p className="font-medium">{sched.date}</p>
                        <p className="text-sm text-text-secondary">{sched.time}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant={sched.status === "LIVE" ? "success" : "blue"}>
                        {sched.status === "LIVE" ? "● Live" : "Coming Soon"}
                      </Badge>
                      {sched.status === "LIVE" && (
                        <Link href={`/schedules/${sched.id}/venue`}>
                          <Button size="sm">Select Seats</Button>
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-1">
            <div className="sticky top-24 bg-bg-surface border border-border-subtle rounded-2xl p-6">
              <p className="text-sm text-text-tertiary">Starting from</p>
              <p className="text-3xl font-extrabold font-[var(--font-display)] mt-1 gradient-text">
                {priceRange}
              </p>

              <div className="mt-5 p-4 bg-accent-blue/10 border border-accent-blue/20 rounded-xl">
                <div className="flex items-center gap-2">
                  <span className="text-lg">🏟️</span>
                  <div>
                    <p className="text-sm font-semibold text-accent-blue">3D Venue Preview</p>
                    <p className="text-xs text-text-secondary mt-0.5">See your view before booking</p>
                  </div>
                </div>
              </div>

              <Link href={`/schedules/${primaryLiveSchedule?.id ?? "demo"}/venue`} className="block mt-5">
                <Button fullWidth size="lg">Book Tickets →</Button>
              </Link>

              <div className="mt-5 flex gap-2">
                <button
                  type="button"
                  onClick={handleSave}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 border rounded-xl text-sm transition-colors ${
                    saved
                      ? "bg-accent-coral/15 border-accent-coral/40 text-accent-coral"
                      : "bg-white/5 border-border-subtle text-text-secondary hover:text-text-primary hover:bg-white/10"
                  }`}
                >
                  <svg className="w-4 h-4" fill={saved ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                  </svg>
                  {saved ? "Saved" : "Save"}
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-white/5 border border-border-subtle rounded-xl text-sm text-text-secondary hover:text-text-primary hover:bg-white/10 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                  </svg>
                  Share
                </button>
              </div>

              <div className="mt-6 pt-5 border-t border-border-subtle">
                <p className="text-xs text-text-tertiary">Presented by</p>
                <p className="text-sm font-medium mt-1">{fallback.organizer}</p>
              </div>
              <div className="mt-5 pt-5 border-t border-border-subtle space-y-2">
                <p className="text-xs text-text-tertiary">• Entry only with valid QR ticket</p>
                <p className="text-xs text-text-tertiary">• Interactive 3D preview verified per seat</p>
                <p className="text-xs text-text-tertiary">• Gates open 1 hour before event</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default function EventDetailPage() {
  return (
    <main className="min-h-screen bg-bg-primary">
      <Navbar />
      <Suspense fallback={<div className="min-h-screen bg-bg-primary" />}>
        <EventDetailContent />
      </Suspense>
      <Footer />
    </main>
  );
}
