"use client";

import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";

const CATEGORIES = [
  { name: "Movies", icon: "🎬", slug: "movies", color: "from-purple-500/20 to-blue-500/20" },
  { name: "Sports", icon: "⚽", slug: "sports", color: "from-green-500/20 to-emerald-500/20" },
  { name: "Theatre", icon: "🎭", slug: "theatre", color: "from-amber-500/20 to-orange-500/20" },
  { name: "Concerts", icon: "🎵", slug: "concerts", color: "from-pink-500/20 to-red-500/20" },
  { name: "Comedy", icon: "😂", slug: "events", color: "from-yellow-500/20 to-amber-500/20" },
  { name: "Festivals", icon: "🎪", slug: "events", color: "from-cyan-500/20 to-teal-500/20" },
];

const FEATURED_EVENTS = [
  { id: "1", title: "AR Rahman Live", category: "Concert", venue: "Kalinga Stadium", city: "Bhubaneswar", date: "Dec 15, 2026", price: "₹1,500", image: "https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?w=800&h=450&fit=crop" },
  { id: "2", title: "Pushpa 3: The Rampage", category: "Movie", venue: "INOX Cinema", city: "Bhubaneswar", date: "Dec 25, 2026", price: "₹250", image: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=800&h=450&fit=crop" },
  { id: "3", title: "ISL: Odisha FC vs Kerala", category: "Sports", venue: "Kalinga Stadium", city: "Bhubaneswar", date: "Jan 5, 2027", price: "₹500", image: "https://images.unsplash.com/photo-1459865264687-595d652de67e?w=800&h=450&fit=crop" },
  { id: "4", title: "Zakir Khan Live", category: "Comedy", venue: "Rabindra Mandap", city: "Bhubaneswar", date: "Jan 10, 2027", price: "₹800", image: "https://images.unsplash.com/photo-1585699324551-f6c309eedeca?w=800&h=450&fit=crop" },
];

export default function LandingPage() {
  return (
    <main className="min-h-screen">
      <Navbar />

      {/* ═══════════════════════ HERO ═══════════════════════ */}
      <section className="relative min-h-[100vh] flex items-center justify-center overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-gradient-to-b from-bg-primary/60 via-bg-primary/40 to-bg-primary z-10" />
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: "url('https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1920&h=1080&fit=crop')" }}
          />
          {/* Animated gradient orbs */}
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-accent-coral/10 rounded-full blur-[120px] animate-pulse" />
          <div className="absolute bottom-1/3 right-1/4 w-96 h-96 bg-accent-blue/10 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: "1s" }} />
        </div>

        {/* Content */}
        <div className="relative z-20 max-w-5xl mx-auto px-4 text-center animate-fade-in-up">
          <Badge variant="coral" size="md">
            ✦ Now Live in Bhubaneswar
          </Badge>

          <h1 className="mt-8 text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-extrabold tracking-tight font-[var(--font-display)] leading-[0.95]">
            Your next
            <br />
            <span className="gradient-text">experience</span>
            <br />
            starts here.
          </h1>

          <p className="mt-6 text-lg sm:text-xl text-text-secondary max-w-2xl mx-auto leading-relaxed">
            Discover events. Explore venues in 3D. Experience your seat before you book it.
            Movies, sports, concerts, theatre — all in one place.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/home">
              <Button size="lg" className="text-base">
                Explore Events
                <svg className="w-5 h-5 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </Button>
            </Link>
            <Link href="/venues/venu-cinema">
              <Button variant="outline" size="lg" className="text-base">
                <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
                </svg>
                Try 3D Venue
              </Button>
            </Link>
          </div>

          {/* Stats */}
          <div className="mt-16 grid grid-cols-3 gap-8 max-w-lg mx-auto">
            {[
              { value: "50+", label: "Events" },
              { value: "15+", label: "Venues" },
              { value: "3D", label: "Seat Preview" },
            ].map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="text-2xl sm:text-3xl font-bold font-[var(--font-display)] gradient-text">{stat.value}</div>
                <div className="text-sm text-text-tertiary mt-1">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-20 animate-bounce">
          <svg className="w-6 h-6 text-text-tertiary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
          </svg>
        </div>
      </section>

      {/* ═══════════════════════ CATEGORIES ═══════════════════════ */}
      <section className="py-24 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl sm:text-4xl font-bold font-[var(--font-display)]">
              Discover by category
            </h2>
            <p className="mt-3 text-text-secondary">
              Find your next unforgettable experience
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {CATEGORIES.map((cat) => (
              <Link
                key={cat.slug + cat.name}
                href={`/${cat.slug}`}
                className={`
                  group relative flex flex-col items-center justify-center p-8 rounded-2xl
                  bg-gradient-to-br ${cat.color}
                  border border-border-subtle hover:border-border-default
                  transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-black/20
                `}
              >
                <span className="text-4xl mb-3 group-hover:scale-110 transition-transform duration-300">{cat.icon}</span>
                <span className="text-sm font-semibold text-text-primary">{cat.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════ FEATURED EVENTS ═══════════════════════ */}
      <section className="py-24 px-4 bg-bg-surface">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-end justify-between mb-10">
            <div>
              <Badge variant="coral">Live Booking</Badge>
              <h2 className="mt-3 text-3xl sm:text-4xl font-bold font-[var(--font-display)]">
                Trending now
              </h2>
            </div>
            <Link href="/events" className="text-sm text-accent-coral hover:text-accent-coral-hover font-medium transition-colors hidden sm:block">
              View all →
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {FEATURED_EVENTS.map((event) => (
              <Link
                key={event.id}
                href={`/events/${event.id}`}
                className="group bg-bg-primary rounded-2xl overflow-hidden border border-border-subtle hover:border-border-default transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-black/30"
              >
                {/* Image */}
                <div className="relative aspect-[4/3] overflow-hidden">
                  <img
                    src={event.image}
                    alt={event.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-bg-primary via-transparent to-transparent" />
                  <div className="absolute top-3 left-3">
                    <Badge variant="coral" size="sm">
                      {event.category}
                    </Badge>
                  </div>
                </div>

                {/* Info */}
                <div className="p-5">
                  <h3 className="text-lg font-bold font-[var(--font-display)] group-hover:text-accent-coral transition-colors line-clamp-1">
                    {event.title}
                  </h3>
                  <div className="mt-2 space-y-1.5">
                    <p className="text-sm text-text-secondary flex items-center gap-1.5">
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      </svg>
                      {event.venue}
                    </p>
                    <p className="text-sm text-text-tertiary flex items-center gap-1.5">
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      {event.date}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-between">
                    <span className="text-accent-coral font-bold">From {event.price}</span>
                    <span className="text-xs text-text-tertiary bg-white/5 px-2 py-1 rounded-lg">Book →</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════ 3D FEATURE SHOWCASE ═══════════════════════ */}
      <section className="py-32 px-4 relative overflow-hidden">
        {/* Background effects */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-accent-blue/5 rounded-full blur-[150px]" />

        <div className="max-w-6xl mx-auto relative">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            {/* Text */}
            <div>
              <Badge variant="blue" size="md">✦ Defining Feature</Badge>
              <h2 className="mt-6 text-4xl sm:text-5xl font-extrabold font-[var(--font-display)] leading-tight">
                Experience your seat
                <br />
                <span className="gradient-text">before you book it</span>
              </h2>
              <p className="mt-6 text-lg text-text-secondary leading-relaxed">
                VENU&apos;s 3D venue engine lets you explore the entire venue, select any seat,
                and see exactly what the event will look like from that position — before you
                spend a single rupee.
              </p>

              <div className="mt-10 space-y-5">
                {[
                  { icon: "🏟️", title: "Full 3D venue overview", desc: "Zoom, pan, and rotate the entire venue layout" },
                  { icon: "💺", title: "Individual seat selection", desc: "Click any seat to see section, row, and pricing" },
                  { icon: "👁️", title: "First-person seat preview", desc: "Look around from your exact seat position" },
                ].map((feature) => (
                  <div key={feature.title} className="flex items-start gap-4">
                    <span className="text-2xl flex-shrink-0 mt-0.5">{feature.icon}</span>
                    <div>
                      <h3 className="font-semibold text-text-primary">{feature.title}</h3>
                      <p className="text-sm text-text-secondary mt-0.5">{feature.desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-10">
                <Link href="/schedules/demo/venue">
                  <Button size="lg" variant="secondary">
                    Try the 3D Experience →
                  </Button>
                </Link>
              </div>
            </div>

            {/* Visual mockup */}
            <div className="relative">
              <div className="aspect-[4/3] rounded-2xl bg-bg-surface border border-border-default overflow-hidden relative group">
                {/* Simulated venue top-down */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-4/5 h-4/5 relative">
                    {/* Screen */}
                    <div className="absolute top-4 left-1/2 -translate-x-1/2 w-3/4 h-2 bg-white/30 rounded-full" />
                    <div className="absolute top-6 left-1/2 -translate-x-1/2 text-xs text-text-tertiary">STAGE</div>

                    {/* Seat rows preview */}
                    {[0, 1, 2, 3, 4, 5, 6, 7].map((row) => (
                      <div
                        key={row}
                        className="absolute flex gap-1 justify-center"
                        style={{
                          top: `${20 + row * 9}%`,
                          left: "10%",
                          right: "10%",
                        }}
                      >
                        {Array.from({ length: 10 + row }, (_, i) => {
                          const colors = ["bg-seat-platinum", "bg-seat-platinum", "bg-seat-gold", "bg-seat-gold", "bg-seat-gold", "bg-seat-silver", "bg-seat-silver", "bg-seat-general"];
                          return (
                            <div
                              key={i}
                              className={`w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-sm ${colors[row]} opacity-70 hover:opacity-100 hover:scale-150 transition-all cursor-pointer`}
                            />
                          );
                        })}
                      </div>
                    ))}

                    {/* Highlight one seat */}
                    <div className="absolute top-[47%] left-[52%] w-3 h-3 bg-accent-coral rounded-sm animate-pulse shadow-lg shadow-accent-coral/50" />
                  </div>
                </div>

                {/* Overlay label */}
                <div className="absolute bottom-4 left-4 glass rounded-xl px-4 py-2">
                  <p className="text-xs text-text-tertiary">Selected</p>
                  <p className="text-sm font-semibold">Gold · Row F · Seat 7</p>
                  <p className="text-xs text-accent-coral font-bold mt-0.5">₹3,500</p>
                </div>
              </div>

              {/* Floating badge */}
              <div className="absolute -top-4 -right-4 glass rounded-xl px-4 py-3 shadow-xl">
                <p className="text-xs text-text-tertiary">3D Preview</p>
                <p className="text-sm font-bold text-accent-blue">Every seat, every venue</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════ CTA ═══════════════════════ */}
      <section className="py-24 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl sm:text-5xl font-extrabold font-[var(--font-display)]">
            Ready to find your next
            <br />
            <span className="gradient-text">experience?</span>
          </h2>
          <p className="mt-5 text-lg text-text-secondary">
            Join VENU today and never book a bad seat again.
          </p>
          <div className="mt-10">
            <Link href="/auth/register">
              <Button size="lg">
                Create Free Account →
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
