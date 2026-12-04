"use client";

import { useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";

const UPCOMING_EVENTS = [
  {
    id: "up-1",
    slug: "diljit-dosanjh",
    title: "Diljit Dosanjh — Dil-Luminati India Tour",
    category: "Concerts",
    venue: "Kalinga Stadium, Bhubaneswar",
    date: "March 15, 2027",
    bookingOpens: "Opens Jan 10 · 12:00 PM",
    price: "From ₹1,999",
    image: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=900&h=540&fit=crop",
  },
  {
    id: "up-2",
    slug: "ipl-2027",
    title: "IPL 2027: Opening Encounter",
    category: "Sports",
    venue: "Barabati Stadium, Cuttack",
    date: "March 22, 2027",
    bookingOpens: "Opens Feb 1 · 10:00 AM",
    price: "From ₹900",
    image: "https://images.unsplash.com/photo-1531415074968-036ba1b575da?w=900&h=540&fit=crop",
  },
  {
    id: "up-3",
    slug: "comic-con",
    title: "Comic Con Bhubaneswar 2027",
    category: "Events",
    venue: "IDCO Exhibition Ground",
    date: "April 5, 2027",
    bookingOpens: "Opens Feb 15 · 11:00 AM",
    price: "From ₹799",
    image: "https://images.unsplash.com/photo-1612036782180-6f0b6cd846fe?w=900&h=540&fit=crop",
  },
  {
    id: "up-4",
    slug: "odyssey-symphony-gala",
    title: "Royal Symphony & Classical Gala",
    category: "Theatre",
    venue: "Rabindra Mandap",
    date: "April 18, 2027",
    bookingOpens: "Opens Mar 1 · 6:00 PM",
    price: "From ₹1,200",
    image: "https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?w=900&h=540&fit=crop",
  },
];

export default function UpcomingPage() {
  const [remindedIds, setRemindedIds] = useState<string[]>([]);

  const toggleReminder = (id: string, title: string) => {
    setRemindedIds((prev) => {
      if (prev.includes(id)) {
        toast("Reminder removed", { icon: "🔕" });
        return prev.filter((item) => item !== id);
      }
      toast.success(`We'll notify you when bookings open for ${title}`);
      return [...prev, id];
    });
  };

  return (
    <main className="min-h-screen bg-bg-primary">
      <Navbar />

      <section className="pt-24 pb-10 px-4 max-w-7xl mx-auto">
        <Badge variant="blue" size="md">Coming Soon</Badge>
        <h1 className="mt-4 text-4xl md:text-5xl font-bold font-[var(--font-display)]">
          Upcoming <span className="gradient-text">Experiences</span>
        </h1>
        <p className="text-text-secondary mt-3 text-lg max-w-2xl">
          Preview upcoming blockbusters, stadium tours, and theatre premieres before ticket sales go live.
        </p>
      </section>

      <section className="px-4 max-w-7xl mx-auto pb-20">
        <div className="grid md:grid-cols-2 gap-6">
          {UPCOMING_EVENTS.map((ev) => {
            const reminded = remindedIds.includes(ev.id);
            return (
              <div
                key={ev.id}
                className="bg-bg-surface border border-border-subtle rounded-2xl overflow-hidden hover:border-border-default transition-all"
              >
                <div className="relative h-56 overflow-hidden">
                  <img src={ev.image} alt={ev.title} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-bg-surface via-bg-surface/30 to-transparent" />
                  <div className="absolute top-4 left-4">
                    <Badge variant="blue">{ev.category}</Badge>
                  </div>
                </div>

                <div className="p-6">
                  <p className="text-xs font-semibold text-accent-blue">{ev.bookingOpens}</p>
                  <Link href={`/events/${ev.slug}`}>
                    <h2 className="mt-1.5 text-xl font-bold font-[var(--font-display)] hover:text-accent-coral transition-colors">
                      {ev.title}
                    </h2>
                  </Link>
                  <p className="text-sm text-text-secondary mt-2">
                    {ev.venue} · {ev.date}
                  </p>
                  <div className="mt-5 flex items-center justify-between gap-3">
                    <span className="font-bold text-accent-coral">{ev.price}</span>
                    <div className="flex gap-2">
                      <Link href={`/events/${ev.slug}`}>
                        <Button size="sm" variant="outline">Details</Button>
                      </Link>
                      <Button
                        size="sm"
                        variant={reminded ? "secondary" : "primary"}
                        onClick={() => toggleReminder(ev.id, ev.title)}
                      >
                        {reminded ? "🔔 Reminder Set" : "Notify Me"}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <Footer />
    </main>
  );
}
