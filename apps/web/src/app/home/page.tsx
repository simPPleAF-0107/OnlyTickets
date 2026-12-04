"use client";

import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";

const CATEGORIES = [
  { name: "Movies", icon: "🎬", slug: "movies" },
  { name: "Sports", icon: "⚽", slug: "sports" },
  { name: "Theatre", icon: "🎭", slug: "theatre" },
  { name: "Concerts", icon: "🎵", slug: "concerts" },
  { name: "Comedy", icon: "😂", slug: "events" },
  { name: "Festivals", icon: "🎪", slug: "events" },
  { name: "Exhibitions", icon: "🎨", slug: "events" },
  { name: "Conferences", icon: "💼", slug: "events" },
];

const FEATURED = {
  title: "AR Rahman — Infinite Love Tour",
  venue: "Kalinga Stadium, Bhubaneswar",
  date: "December 15, 2026",
  image: "https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?w=1400&h=600&fit=crop",
  price: "₹1,500",
  slug: "ar-rahman-infinite-love-tour",
};

const LIVE_EVENTS = [
  { id: "1", title: "AR Rahman Live", category: "Concert", venue: "Kalinga Stadium", date: "Dec 15", price: "₹1,500", image: "https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?w=600&h=400&fit=crop", slug: "ar-rahman-live" },
  { id: "2", title: "Pushpa 3", category: "Movie", venue: "INOX Esplanade", date: "Dec 25", price: "₹250", image: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=600&h=400&fit=crop", slug: "pushpa-3" },
  { id: "3", title: "ISL: Odisha FC vs Kerala", category: "Sports", venue: "Kalinga Stadium", date: "Jan 5", price: "₹500", image: "https://images.unsplash.com/photo-1459865264687-595d652de67e?w=600&h=400&fit=crop", slug: "isl-odisha-fc" },
  { id: "4", title: "Zakir Khan Live", category: "Comedy", venue: "Rabindra Mandap", date: "Jan 10", price: "₹800", image: "https://images.unsplash.com/photo-1585699324551-f6c309eedeca?w=600&h=400&fit=crop", slug: "zakir-khan" },
  { id: "5", title: "Arijit Singh", category: "Concert", venue: "IDCO Exhibition Ground", date: "Jan 20", price: "₹2,000", image: "https://images.unsplash.com/photo-1501386761578-eac5c94b0a08?w=600&h=400&fit=crop", slug: "arijit-singh" },
  { id: "6", title: "Hamlet — Stage Play", category: "Theatre", venue: "Rabindra Mandap", date: "Feb 1", price: "₹600", image: "https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?w=600&h=400&fit=crop", slug: "hamlet" },
];

const UPCOMING = [
  { id: "7", title: "Diljit Dosanjh — Dil-Luminati", category: "Concert", date: "Mar 15", image: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&h=400&fit=crop", slug: "diljit-dosanjh" },
  { id: "8", title: "IPL 2027: Opening Match", category: "Sports", date: "Mar 22", image: "https://images.unsplash.com/photo-1531415074968-036ba1b575da?w=600&h=400&fit=crop", slug: "ipl-2027" },
  { id: "9", title: "Comic Con Bhubaneswar", category: "Festival", date: "Apr 5", image: "https://images.unsplash.com/photo-1612036782180-6f0b6cd846fe?w=600&h=400&fit=crop", slug: "comic-con" },
];

function EventCard({ event }: { event: typeof LIVE_EVENTS[0] }) {
  return (
    <Link
      href={`/events/${event.slug}`}
      className="group bg-bg-surface rounded-2xl overflow-hidden border border-border-subtle hover:border-border-default transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-black/30"
    >
      <div className="relative aspect-[4/3] overflow-hidden">
        <img src={event.image} alt={event.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
        <div className="absolute inset-0 bg-gradient-to-t from-bg-surface via-transparent to-transparent" />
        <div className="absolute top-3 left-3">
          <Badge variant="coral">{event.category}</Badge>
        </div>
      </div>
      <div className="p-4">
        <h3 className="font-bold font-[var(--font-display)] group-hover:text-accent-coral transition-colors line-clamp-1">{event.title}</h3>
        <div className="mt-2 flex items-center gap-1.5 text-sm text-text-secondary">
          <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /></svg>
          <span className="truncate">{event.venue}</span>
        </div>
        <div className="mt-1 flex items-center gap-1.5 text-sm text-text-tertiary">
          <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
          {event.date}
        </div>
        <div className="mt-3 flex items-center justify-between">
          <span className="text-accent-coral font-bold text-sm">From {event.price}</span>
          <span className="text-xs text-text-tertiary bg-white/5 px-2.5 py-1 rounded-lg group-hover:bg-accent-coral/10 group-hover:text-accent-coral transition-colors">Book →</span>
        </div>
      </div>
    </Link>
  );
}

export default function HomePage() {
  return (
    <main className="min-h-screen bg-bg-primary">
      <Navbar />

      <div className="pt-20">
        {/* ═══ Featured Banner ═══ */}
        <section className="px-4 pt-6">
          <div className="max-w-7xl mx-auto">
            <Link href={`/events/${FEATURED.slug}`} className="block group">
              <div className="relative h-[320px] sm:h-[400px] lg:h-[480px] rounded-3xl overflow-hidden">
                <img src={FEATURED.image} alt={FEATURED.title} className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-1000" />
                <div className="absolute inset-0 bg-gradient-to-t from-bg-primary via-bg-primary/40 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-10">
                  <Badge variant="coral" size="md">🔥 Featured</Badge>
                  <h2 className="mt-3 text-2xl sm:text-4xl lg:text-5xl font-extrabold font-[var(--font-display)] leading-tight">{FEATURED.title}</h2>
                  <p className="mt-2 text-text-secondary">{FEATURED.venue} · {FEATURED.date}</p>
                  <div className="mt-4 flex items-center gap-4">
                    <span className="text-accent-coral font-bold text-lg">From {FEATURED.price}</span>
                    <Button size="sm">Book Now →</Button>
                  </div>
                </div>
              </div>
            </Link>
          </div>
        </section>

        {/* ═══ Categories ═══ */}
        <section className="px-4 mt-12">
          <div className="max-w-7xl mx-auto">
            <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none">
              {CATEGORIES.map((cat) => (
                <Link
                  key={cat.name}
                  href={`/${cat.slug}`}
                  className="flex-shrink-0 flex items-center gap-2 px-5 py-3 bg-bg-surface border border-border-subtle rounded-xl hover:border-border-default hover:bg-bg-elevated transition-all text-sm font-medium"
                >
                  <span>{cat.icon}</span>
                  <span>{cat.name}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* ═══ Live Booking ═══ */}
        <section className="px-4 mt-14">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-end justify-between mb-6">
              <div>
                <Badge variant="success">● Live Booking</Badge>
                <h2 className="mt-2 text-2xl sm:text-3xl font-bold font-[var(--font-display)]">Happening now</h2>
              </div>
              <Link href="/events" className="text-sm text-accent-coral hover:text-accent-coral-hover font-medium transition-colors hidden sm:block">View all →</Link>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {LIVE_EVENTS.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          </div>
        </section>

        {/* ═══ Upcoming ═══ */}
        <section className="px-4 mt-16 pb-10">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-end justify-between mb-6">
              <div>
                <Badge variant="blue">Coming Soon</Badge>
                <h2 className="mt-2 text-2xl sm:text-3xl font-bold font-[var(--font-display)]">Upcoming experiences</h2>
              </div>
              <Link href="/upcoming" className="text-sm text-accent-blue hover:text-accent-blue-hover font-medium transition-colors hidden sm:block">View all →</Link>
            </div>
            <div className="grid sm:grid-cols-3 gap-5">
              {UPCOMING.map((event) => (
                <Link
                  key={event.id}
                  href={`/events/${event.slug}`}
                  className="group relative h-56 rounded-2xl overflow-hidden border border-border-subtle hover:border-border-default transition-all"
                >
                  <img src={event.image} alt={event.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                  <div className="absolute inset-0 bg-gradient-to-t from-bg-primary via-bg-primary/50 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-5">
                    <Badge variant="blue" size="sm">{event.category}</Badge>
                    <h3 className="mt-2 font-bold font-[var(--font-display)] group-hover:text-accent-blue transition-colors">{event.title}</h3>
                    <p className="text-sm text-text-tertiary mt-1">{event.date}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* ═══ 3D CTA ═══ */}
        <section className="px-4 py-16 bg-bg-surface">
          <div className="max-w-4xl mx-auto text-center">
            <span className="text-4xl">🏟️</span>
            <h2 className="mt-4 text-3xl font-bold font-[var(--font-display)]">
              See your view <span className="gradient-text">before you book</span>
            </h2>
            <p className="mt-3 text-text-secondary max-w-xl mx-auto">
              VENU&apos;s 3D venue engine lets you explore the stage, stadium, or screen from your exact seat.
            </p>
            <Link href="/schedules/demo/venue">
              <Button size="lg" variant="secondary" className="mt-6">Try the 3D Experience →</Button>
            </Link>
          </div>
        </section>
      </div>

      <Footer />
    </main>
  );
}
