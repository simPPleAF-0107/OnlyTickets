"use client";

import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Badge from "@/components/ui/Badge";

const EVENTS_DATA = [
  { id: "1", title: "ISL: Odisha FC vs Kerala Blasters", category: "Football", venue: "Kalinga Stadium", date: "Jan 5", price: "₹500", image: "https://images.unsplash.com/photo-1459865264687-595d652de67e?w=600&h=400&fit=crop", slug: "isl-odisha-fc" },
  { id: "2", title: "IPL 2027: Opening Match", category: "Cricket", venue: "Kalinga Stadium", date: "Mar 22", price: "₹800", image: "https://images.unsplash.com/photo-1531415074968-036ba1b575da?w=600&h=400&fit=crop", slug: "ipl-2027" },
  { id: "3", title: "Hockey India League", category: "Hockey", venue: "Birsa Munda Stadium", date: "Feb 10", price: "₹400", image: "https://images.unsplash.com/photo-1580748142073-f52d92de6600?w=600&h=400&fit=crop", slug: "hockey-india" },
];

export default function SportsPage() {
  return (
    <main className="min-h-screen bg-bg-primary">
      <Navbar />
      <div className="pt-20">
        <div className="relative h-48 sm:h-64 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-green-900/50 to-emerald-900/50" />
          <div className="absolute inset-0 bg-gradient-to-t from-bg-primary to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-6 max-w-7xl mx-auto">
            <span className="text-4xl mb-2 block">⚽</span>
            <h1 className="text-3xl sm:text-4xl font-extrabold font-[var(--font-display)]">Sports</h1>
            <p className="text-text-secondary mt-1">Live matches & tournaments</p>
          </div>
        </div>
        <div className="px-4 mt-8 pb-20">
          <div className="max-w-7xl mx-auto grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {EVENTS_DATA.map((event) => (
              <Link key={event.id} href={`/events/${event.slug}`} className="group bg-bg-surface rounded-2xl overflow-hidden border border-border-subtle hover:border-border-default transition-all duration-300 hover:-translate-y-1">
                <div className="relative aspect-[16/10] overflow-hidden">
                  <img src={event.image} alt={event.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                  <div className="absolute inset-0 bg-gradient-to-t from-bg-surface via-transparent to-transparent" />
                  <div className="absolute top-3 left-3"><Badge variant="success">{event.category}</Badge></div>
                </div>
                <div className="p-4">
                  <h3 className="font-bold font-[var(--font-display)] group-hover:text-accent-coral transition-colors">{event.title}</h3>
                  <p className="text-sm text-text-tertiary mt-1">📍 {event.venue} · 📅 {event.date}</p>
                  <p className="text-accent-coral font-bold text-sm mt-2">From {event.price}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
      <Footer />
    </main>
  );
}
