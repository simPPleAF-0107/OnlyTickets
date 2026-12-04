export interface CatalogEvent {
  id: string;
  slug: string;
  aliases: string[];
  title: string;
  category: string;
  venue: string;
  city: string;
  date: string;
  time: string;
  duration: string;
  ageLimit: string;
  language: string;
  description: string;
  image: string;
  minPrice: number;
  priceRange: string;
  organizer: string;
  schedules: Array<{
    id: string;
    date: string;
    time: string;
    status: "LIVE" | "COMING_SOON";
  }>;
  tags: string[];
}

export const CATALOG_EVENTS: CatalogEvent[] = [
  {
    id: "1",
    slug: "ar-rahman-live",
    aliases: ["ar-rahman-infinite-love-tour", "ar-rahman-jai-ho-tour-bbsr"],
    title: "AR Rahman — Infinite Love Tour",
    category: "Concert",
    venue: "Kalinga Stadium",
    city: "Bhubaneswar",
    date: "December 15, 2026",
    time: "7:00 PM IST",
    duration: "3 hours",
    ageLimit: "All ages",
    language: "Tamil, Hindi, English",
    description:
      'Experience the magic of AR Rahman live! The Oscar-winning maestro brings his Infinite Love Tour to Bhubaneswar with a full symphony orchestra, immersive spatial visuals, and unforgettable classics from "Roja" to "Jai Ho".',
    image: "https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?w=1400&h=700&fit=crop",
    minPrice: 800,
    priceRange: "₹800 — ₹5,000",
    organizer: "Live Nation India",
    schedules: [
      { id: "sched-1", date: "Dec 15, 2026", time: "7:00 PM", status: "LIVE" },
      { id: "sched-2", date: "Dec 16, 2026", time: "7:00 PM", status: "COMING_SOON" },
    ],
    tags: ["AR Rahman", "Concert", "Live Music", "Orchestra"],
  },
  {
    id: "2",
    slug: "pushpa-3",
    aliases: ["pushpa-3-the-rampage"],
    title: "Pushpa 3: The Rampage",
    category: "Movie",
    venue: "VENU Cinema",
    city: "Bhubaneswar",
    date: "December 25, 2026",
    time: "9:30 PM IST",
    duration: "2 hrs 45 mins",
    ageLimit: "UA 16+",
    language: "Telugu, Hindi",
    description:
      "The blockbuster action saga returns in Dolby Atmos. Inspect every row in 3D before locking in your recliner or Platinum front-center seats.",
    image: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=1400&h=700&fit=crop",
    minPrice: 800,
    priceRange: "₹800 — ₹5,000",
    organizer: "Mythri Movie Makers",
    schedules: [
      { id: "pushpa-evening", date: "Dec 25, 2026", time: "6:15 PM", status: "LIVE" },
      { id: "pushpa-night", date: "Dec 25, 2026", time: "9:30 PM", status: "LIVE" },
    ],
    tags: ["Action", "Dolby Atmos", "Blockbuster"],
  },
  {
    id: "3",
    slug: "isl-odisha-fc",
    aliases: ["isl-odisha-fc-vs-mumbai", "india-vs-australia-odi-2027"],
    title: "ISL: Odisha FC vs Kerala Blasters",
    category: "Sports",
    venue: "Kalinga Stadium",
    city: "Bhubaneswar",
    date: "January 5, 2027",
    time: "7:30 PM IST",
    duration: "2 hours",
    ageLimit: "All ages",
    language: "English, Hindi",
    description:
      "Electric floodlit Indian Super League clash at Kalinga Stadium. Preview sightlines across stands in interactive 3D before booking.",
    image: "https://images.unsplash.com/photo-1459865264687-595d652de67e?w=1400&h=700&fit=crop",
    minPrice: 500,
    priceRange: "₹500 — ₹5,000",
    organizer: "Football Sports Development Ltd",
    schedules: [
      { id: "isl-matchday", date: "Jan 5, 2027", time: "7:30 PM", status: "LIVE" },
    ],
    tags: ["Football", "ISL", "Stadium"],
  },
  {
    id: "4",
    slug: "zakir-khan",
    aliases: ["zakir-khan-live-bbsr"],
    title: "Zakir Khan — Tathastu Live",
    category: "Comedy",
    venue: "Rabindra Mandap",
    city: "Bhubaneswar",
    date: "January 10, 2027",
    time: "8:00 PM IST",
    duration: "1 hr 45 mins",
    ageLimit: "16+",
    language: "Hindi",
    description:
      "An intimate evening of storytelling, wit, and stand-up comedy with Zakir Khan live on stage.",
    image: "https://images.unsplash.com/photo-1585699324551-f6c309eedeca?w=1400&h=700&fit=crop",
    minPrice: 800,
    priceRange: "₹800 — ₹5,000",
    organizer: "OnlyTickets Live",
    schedules: [
      { id: "zakir-bbsr", date: "Jan 10, 2027", time: "8:00 PM", status: "LIVE" },
    ],
    tags: ["Stand-up", "Comedy", "Storytelling"],
  },
  {
    id: "5",
    slug: "hamlet",
    aliases: ["hamlet-royal-shakespeare-bbsr"],
    title: "Hamlet — A Modern Retelling",
    category: "Theatre",
    venue: "Rabindra Mandap",
    city: "Bhubaneswar",
    date: "February 1, 2027",
    time: "6:30 PM IST",
    duration: "2 hrs 30 mins",
    ageLimit: "12+",
    language: "English",
    description:
      "A contemporary theatrical revival of Shakespeare's tragedy featuring dramatic lighting design and live chamber acoustics.",
    image: "https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?w=1400&h=700&fit=crop",
    minPrice: 600,
    priceRange: "₹600 — ₹3,500",
    organizer: "National Theatre Ensemble",
    schedules: [
      { id: "hamlet-gala", date: "Feb 1, 2027", time: "6:30 PM", status: "LIVE" },
    ],
    tags: ["Theatre", "Shakespeare", "Drama"],
  },
];

export function findEventBySlugOrId(slugOrId: string): CatalogEvent {
  const key = decodeURIComponent(slugOrId).toLowerCase();
  return (
    CATALOG_EVENTS.find(
      (ev) =>
        ev.slug.toLowerCase() === key ||
        ev.id === key ||
        ev.aliases.some((alias) => alias.toLowerCase() === key),
    ) ?? CATALOG_EVENTS[0]
  );
}
