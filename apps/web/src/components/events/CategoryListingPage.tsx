"use client";

import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Badge from "@/components/ui/Badge";
import Skeleton from "@/components/ui/Skeleton";
import { useCityStore } from "@/stores/cityStore";
import { useEvents } from "@/hooks/useApi";

interface CategoryListingPageProps {
  categorySlug: string;
  title: string;
  subtitle: string;
  icon: string;
  gradientClass: string;
  badgeVariant?: "coral" | "blue" | "success" | "warning" | "default";
}

export default function CategoryListingPage({
  categorySlug,
  title,
  subtitle,
  icon,
  gradientClass,
  badgeVariant = "coral",
}: CategoryListingPageProps) {
  const selectedCity = useCityStore((s) => s.selectedCity);
  const { data: events, isLoading } = useEvents({
    category: categorySlug,
    city_id: selectedCity?.slug,
  });

  const list = events ?? [];

  return (
    <main className="min-h-screen bg-bg-primary">
      <Navbar />
      <div className="pt-20">
        <div className="relative h-48 sm:h-64 overflow-hidden">
          <div className={`absolute inset-0 bg-gradient-to-r ${gradientClass}`} />
          <div className="absolute inset-0 bg-gradient-to-t from-bg-primary to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-6 max-w-7xl mx-auto">
            <span className="text-4xl mb-2 block">{icon}</span>
            <h1 className="text-3xl sm:text-4xl font-extrabold font-[var(--font-display)]">{title}</h1>
            <p className="text-text-secondary mt-1">{subtitle}</p>
          </div>
        </div>

        <div className="px-4 mt-8 pb-20">
          {isLoading ? (
            <div className="max-w-7xl mx-auto grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-72 w-full rounded-2xl" />
              ))}
            </div>
          ) : list.length === 0 ? (
            <div className="max-w-7xl mx-auto bg-bg-surface border border-border-subtle rounded-2xl p-12 text-center">
              <p className="text-lg font-semibold">No live {title.toLowerCase()} in {selectedCity?.name || "your city"} yet</p>
              <Link href="/events" className="text-sm text-accent-coral hover:underline mt-2 inline-block">
                Explore all events →
              </Link>
            </div>
          ) : (
            <div className="max-w-7xl mx-auto grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {list.map((event) => {
                const priceInr = event.min_price_minor ? Math.round(event.min_price_minor / 100) : 800;
                const dateStr = event.next_starts_at
                  ? new Date(event.next_starts_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })
                  : "Upcoming";

                return (
                  <Link
                    key={event.id}
                    href={`/events/${event.slug}`}
                    className="group bg-bg-surface rounded-2xl overflow-hidden border border-border-subtle hover:border-border-default transition-all duration-300 hover:-translate-y-1"
                  >
                    <div className="relative aspect-[16/10] overflow-hidden">
                      <img
                        src={event.cover_image_url || "https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?w=600"}
                        alt={event.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-bg-surface via-transparent to-transparent" />
                      <div className="absolute top-3 left-3">
                        <Badge variant={badgeVariant}>{event.category_name || title}</Badge>
                      </div>
                    </div>
                    <div className="p-4">
                      <h3 className="font-bold font-[var(--font-display)] group-hover:text-accent-coral transition-colors">
                        {event.title}
                      </h3>
                      <p className="text-sm text-text-tertiary mt-1">
                        📍 {event.venue_name || "VENU Cinema"} · 📅 {dateStr}
                      </p>
                      <p className="text-accent-coral font-bold text-sm mt-2">
                        From ₹{priceInr.toLocaleString("en-IN")}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
      <Footer />
    </main>
  );
}
