"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { useVenueDetail, useVenueSections } from "@/hooks/useApi";

function VenueDetailContent() {
  const params = useParams();
  const rawSlug = (params?.slug as string) || "venu-cinema-bhubaneswar";
  const slug = rawSlug === "venu-cinema" ? "venu-cinema-bhubaneswar" : rawSlug;

  const { data: venue } = useVenueDetail(slug);
  const { data: sections } = useVenueSections(venue?.id ?? slug);

  const title = venue?.name ?? "VENU Cinema — Bhubaneswar";
  const capacity = venue?.total_capacity ?? 200;
  const description =
    venue?.description ??
    "Explore stepped seating tiers, aisle accessibility, and real-time first-person stage views before reserving tickets.";

  return (
    <div className="pt-24 pb-20 px-4 max-w-5xl mx-auto">
      <Badge variant="blue" size="md">3D Verified Venue · {venue?.venue_type || "CINEMA"}</Badge>
      <h1 className="mt-4 text-3xl sm:text-5xl font-extrabold font-[var(--font-display)]">
        {title}
      </h1>
      <p className="mt-3 text-text-secondary max-w-2xl">{description}</p>
      {venue?.address && (
        <p className="mt-2 text-xs text-text-tertiary">📍 {venue.address}</p>
      )}

      <div className="mt-8 grid sm:grid-cols-3 gap-4">
        <div className="bg-bg-surface border border-border-subtle rounded-2xl p-5">
          <p className="text-xs text-text-tertiary">3D Camera Coverage</p>
          <p className="text-2xl font-bold font-[var(--font-display)] mt-1 text-accent-coral">100% of Seats</p>
        </div>
        <div className="bg-bg-surface border border-border-subtle rounded-2xl p-5">
          <p className="text-xs text-text-tertiary">Seating Sections</p>
          <p className="text-2xl font-bold font-[var(--font-display)] mt-1">
            {sections && sections.length > 0 ? `${sections.length} Zones` : "4 Color-Coded Zones"}
          </p>
        </div>
        <div className="bg-bg-surface border border-border-subtle rounded-2xl p-5">
          <p className="text-xs text-text-tertiary">Total Capacity</p>
          <p className="text-2xl font-bold font-[var(--font-display)] mt-1">{capacity} Seats</p>
        </div>
      </div>

      {sections && sections.length > 0 && (
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {sections.map((sec) => (
            <div key={sec.id} className="bg-bg-surface border border-border-subtle rounded-xl p-4">
              <p className="font-semibold text-sm">{sec.name}</p>
              <p className="text-xs text-text-tertiary mt-1">
                {sec.capacity ?? "—"} seats · {sec.section_type}
              </p>
            </div>
          ))}
        </div>
      )}

      <div className="mt-8 bg-bg-surface border border-border-subtle rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold font-[var(--font-display)]">Step inside the interactive 3D venue</h2>
          <p className="text-sm text-text-secondary mt-1">
            Inspect every row from Platinum to General and look around from any seat.
          </p>
        </div>
        <Link href="/schedules/demo/venue">
          <Button size="lg">Launch 3D Seat Explorer →</Button>
        </Link>
      </div>
    </div>
  );
}

export default function VenueDetailPage() {
  return (
    <main className="min-h-screen bg-bg-primary">
      <Navbar />
      <Suspense fallback={<div className="min-h-screen bg-bg-primary" />}>
        <VenueDetailContent />
      </Suspense>
      <Footer />
    </main>
  );
}
