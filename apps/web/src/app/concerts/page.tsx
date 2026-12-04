"use client";

import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Badge from "@/components/ui/Badge";

const EVENTS_DATA = [
  { id: "1", title: "AR Rahman — Infinite Love Tour", category: "Live", venue: "Kalinga Stadium", date: "Dec 15", price: "₹1,500", image: "https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?w=600&h=400&fit=crop", slug: "ar-rahman-live" },
  { id: "2", title: "Arijit Singh Live", category: "Live", venue: "IDCO Exhibition Ground", date: "Jan 20", price: "₹2,000", image: "https://images.unsplash.com/photo-1501386761578-eac5c94b0a08?w=600&h=400&fit=crop", slug: "arijit-singh" },
  { id: "3", title: "Diljit Dosanjh — Dil-Luminati", category: "Tour", venue: "TBA", date: "Mar 15", price: "₹2,500", image: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&h=400&fit=crop", slug: "diljit-dosanjh" },
];

export default function ConcertsPage() {
  return (
    <main className="min-h-screen bg-bg-primary">
      <Navbar />
      <div className="pt-20">
        <div className="relative h-48 sm:h-64 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-pink-900/50 to-red-900/50" />
          <div className="absolute inset-0 bg-gradient-to-t from-bg-primary to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-6 max-w-7xl mx-auto">
            <span className="text-4xl mb-2 block">🎵</span>
            <h1 className="text-3xl sm:text-4xl font-extrabold font-[var(--font-display)]">Concerts</h1>
            <p className="text-text-secondary mt-1">Live music & performances</p>
          </div>
        </div>
        <div className="px-4 mt-8 pb-20">
          <div className="max-w-7xl mx-auto grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {EVENTS_DATA.map((event) => (
              <Link key={event.id} href={`/events/${event.slug}`} className="group bg-bg-surface rounded-2xl overflow-hidden border border-border-subtle hover:border-border-default transition-all duration-300 hover:-translate-y-1">
                <div className="relative aspect-[16/10] overflow-hidden">
                  <img src={event.image} alt={event.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                  <div className="absolute inset-0 bg-gradient-to-t from-bg-surface via-transparent to-transparent" />
                  <div className="absolute top-3 left-3"><Badge variant="coral">{event.category}</Badge></div>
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
