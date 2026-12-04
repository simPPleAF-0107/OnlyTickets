"use client";

import { useState } from "react";
import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Badge from "@/components/ui/Badge";

const LANGUAGES = ["All", "Hindi", "Telugu", "Tamil", "English", "Kannada", "Malayalam"];

const MOVIES = [
  { id: "1", title: "Pushpa 3: The Rampage", lang: "Telugu", genre: "Action", venue: "INOX Esplanade", price: "₹250", image: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=600&h=400&fit=crop", slug: "pushpa-3" },
  { id: "2", title: "War 2", lang: "Hindi", genre: "Action", venue: "Cinepolis", price: "₹300", image: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=600&h=400&fit=crop", slug: "war-2" },
  { id: "3", title: "The Batman 2", lang: "English", genre: "Thriller", venue: "PVR Icon", price: "₹350", image: "https://images.unsplash.com/photo-1440404653325-ab127d49abc1?w=600&h=400&fit=crop", slug: "batman-2" },
  { id: "4", title: "Kantara: Chapter 2", lang: "Kannada", genre: "Fantasy", venue: "INOX Esplanade", price: "₹250", image: "https://images.unsplash.com/photo-1594909122845-11baa439b7bf?w=600&h=400&fit=crop", slug: "kantara-2" },
];

export default function MoviesPage() {
  const [selectedLang, setSelectedLang] = useState("All");

  const filteredMovies =
    selectedLang === "All"
      ? MOVIES
      : MOVIES.filter((m) => m.lang.toLowerCase() === selectedLang.toLowerCase());

  return (
    <main className="min-h-screen bg-bg-primary">
      <Navbar />
      <div className="pt-20">
        {/* Hero */}
        <div className="relative h-48 sm:h-64 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-purple-900/50 to-blue-900/50" />
          <div className="absolute inset-0 bg-gradient-to-t from-bg-primary to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-6 max-w-7xl mx-auto">
            <span className="text-4xl mb-2 block">🎬</span>
            <h1 className="text-3xl sm:text-4xl font-extrabold font-[var(--font-display)]">Movies</h1>
            <p className="text-text-secondary mt-1">Now showing &amp; upcoming releases</p>
          </div>
        </div>

        {/* Filters */}
        <div className="px-4 mt-6">
          <div className="max-w-7xl mx-auto flex gap-2 overflow-x-auto pb-2">
            {LANGUAGES.map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setSelectedLang(lang)}
                className={`flex-shrink-0 px-4 py-2 rounded-lg text-sm font-medium border transition-all ${
                  selectedLang === lang
                    ? "bg-accent-coral border-accent-coral text-white"
                    : "bg-bg-surface border-border-subtle text-text-secondary hover:border-border-default hover:text-text-primary"
                }`}
              >
                {lang}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        <div className="px-4 mt-8 pb-20">
          {filteredMovies.length === 0 ? (
            <div className="max-w-7xl mx-auto bg-bg-surface border border-border-subtle rounded-2xl p-12 text-center">
              <p className="text-lg font-semibold">No {selectedLang} releases currently live</p>
              <p className="text-sm text-text-secondary mt-1">Try selecting All or check upcoming schedules soon.</p>
            </div>
          ) : (
            <div className="max-w-7xl mx-auto grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {filteredMovies.map((movie) => (
                <Link
                  key={movie.id}
                  href={`/events/${movie.slug}`}
                  className="group bg-bg-surface rounded-2xl overflow-hidden border border-border-subtle hover:border-border-default transition-all duration-300 hover:-translate-y-1"
                >
                  <div className="relative aspect-[2/3] overflow-hidden">
                    <img src={movie.image} alt={movie.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                    <div className="absolute inset-0 bg-gradient-to-t from-bg-surface via-transparent to-transparent" />
                    <div className="absolute top-3 left-3 flex gap-2">
                      <Badge variant="coral">{movie.lang}</Badge>
                    </div>
                  </div>
                  <div className="p-4">
                    <h3 className="font-bold font-[var(--font-display)] line-clamp-1 group-hover:text-accent-coral transition-colors">{movie.title}</h3>
                    <p className="text-sm text-text-tertiary mt-1">{movie.genre} · {movie.venue}</p>
                    <p className="text-accent-coral font-bold text-sm mt-2">From {movie.price}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
      <Footer />
    </main>
  );
}
