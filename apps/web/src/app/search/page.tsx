"use client";

import { useState } from "react";
import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import { useEvents, useVenues } from "@/hooks/useApi";

const TRENDING = ["AR Rahman", "Pushpa", "ODI", "Hamlet", "TEDx", "Diljit"];

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const trimmed = query.trim();

  const { data: eventResults, isFetching } = useEvents(
    trimmed.length > 0 ? { q: trimmed } : undefined,
  );
  const { data: venues } = useVenues();

  const matchedVenues =
    trimmed.length > 0
      ? (venues ?? []).filter((v) =>
          `${v.name} ${v.address ?? ""}`.toLowerCase().includes(trimmed.toLowerCase()),
        )
      : [];
  const matchedEvents = trimmed.length > 0 ? (eventResults ?? []) : [];

  return (
    <main className="min-h-screen bg-bg-primary">
      <Navbar />
      <div className="pt-24 pb-20 px-4">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-2xl sm:text-3xl font-bold font-[var(--font-display)]">Search</h1>

          <div className="mt-6 relative">
            <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text-tertiary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Search events, artists, venues..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full bg-bg-surface border border-border-default rounded-2xl pl-12 pr-4 py-4 text-lg focus:outline-none focus:border-accent-blue focus:ring-1 focus:ring-accent-blue/30 transition-all"
              autoFocus
            />
          </div>

          {trimmed.length === 0 ? (
            <div className="mt-10">
              <h3 className="text-sm font-semibold text-text-secondary mb-3">🔥 Trending Searches</h3>
              <div className="flex flex-wrap gap-2">
                {TRENDING.map((term) => (
                  <button
                    key={term}
                    onClick={() => setQuery(term)}
                    className="px-4 py-2 bg-bg-surface border border-border-subtle rounded-xl text-sm hover:border-border-default hover:bg-bg-elevated transition-all"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          ) : matchedEvents.length > 0 || matchedVenues.length > 0 ? (
            <div className="mt-6 space-y-2">
              {matchedEvents.map((ev) => (
                <Link
                  key={ev.id}
                  href={`/events/${ev.slug}`}
                  className="flex items-center gap-4 p-4 bg-bg-surface border border-border-subtle rounded-xl hover:border-border-default transition-all group"
                >
                  <div className="w-10 h-10 bg-white/5 rounded-lg flex items-center justify-center text-lg">
                    🎫
                  </div>
                  <div>
                    <p className="font-medium group-hover:text-accent-coral transition-colors">{ev.title}</p>
                    <p className="text-sm text-text-tertiary">
                      {ev.category_name || "Event"} · {ev.venue_name || "VENU Cinema"}
                    </p>
                  </div>
                </Link>
              ))}
              {matchedVenues.map((v) => (
                <Link
                  key={v.id}
                  href={`/venues/${v.slug}`}
                  className="flex items-center gap-4 p-4 bg-bg-surface border border-border-subtle rounded-xl hover:border-border-default transition-all group"
                >
                  <div className="w-10 h-10 bg-white/5 rounded-lg flex items-center justify-center text-lg">
                    🏟️
                  </div>
                  <div>
                    <p className="font-medium group-hover:text-accent-coral transition-colors">{v.name}</p>
                    <p className="text-sm text-text-tertiary">
                      {v.venue_type} · {v.total_capacity || 200} capacity
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          ) : isFetching ? (
            <p className="mt-10 text-center text-text-secondary text-sm">Searching...</p>
          ) : (
            <div className="mt-16 text-center text-text-tertiary">
              <p className="text-4xl mb-3">🔍</p>
              <p>No results for &quot;{query}&quot;</p>
              <p className="text-sm mt-1">Try different keywords</p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
