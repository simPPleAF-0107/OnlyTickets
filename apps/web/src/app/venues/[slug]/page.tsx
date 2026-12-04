"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";

function VenueDetailContent() {
  const params = useParams();
  const slug = (params?.slug as string) || "venu-cinema-bhubaneswar";

  const isStadium = slug.includes("stadium");
  const title = isStadium ? "Kalinga Stadium" : "VENU Cinema — Bhubaneswar";

  return (
    <div className="pt-24 pb-20 px-4 max-w-5xl mx-auto">
      <Badge variant="blue" size="md">3D Verified Venue</Badge>
      <h1 className="mt-4 text-3xl sm:text-5xl font-extrabold font-[var(--font-display)]">
        {title}
      </h1>
      <p className="mt-3 text-text-secondary max-w-2xl">
        Explore stepped seating tiers, aisle accessibility, and real-time first-person stage views before reserving tickets.
      </p>

      <div className="mt-8 grid sm:grid-cols-3 gap-4">
        <div className="bg-bg-surface border border-border-subtle rounded-2xl p-5">
          <p className="text-xs text-text-tertiary">3D Camera Coverage</p>
          <p className="text-2xl font-bold font-[var(--font-display)] mt-1 text-accent-coral">100% of Seats</p>
        </div>
        <div className="bg-bg-surface border border-border-subtle rounded-2xl p-5">
          <p className="text-xs text-text-tertiary">Price Tiers</p>
          <p className="text-2xl font-bold font-[var(--font-display)] mt-1">4 Color-Coded Zones</p>
        </div>
        <div className="bg-bg-surface border border-border-subtle rounded-2xl p-5">
          <p className="text-xs text-text-tertiary">Location</p>
          <p className="text-2xl font-bold font-[var(--font-display)] mt-1">Bhubaneswar, IN</p>
        </div>
      </div>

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
