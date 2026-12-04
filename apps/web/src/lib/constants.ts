// ═══════════════════════════════════════════════════════════════════
// VENU — Constants
// ═══════════════════════════════════════════════════════════════════

import type { Category, CategoryItem, City } from "@/types";

// ── Categories ─────────────────────────────────────────────────────

export const CATEGORIES: CategoryItem[] = [
  { id: "movies", label: "Movies", icon: "🎬", gradient: "from-red-600 to-orange-500" },
  { id: "sports", label: "Sports", icon: "⚽", gradient: "from-green-600 to-emerald-500" },
  { id: "theatre", label: "Theatre", icon: "🎭", gradient: "from-purple-600 to-violet-500" },
  { id: "concerts", label: "Concerts", icon: "🎵", gradient: "from-blue-600 to-indigo-500" },
  { id: "events", label: "Events", icon: "🎪", gradient: "from-amber-600 to-yellow-500" },
];

// ── Popular Cities ─────────────────────────────────────────────────

export const POPULAR_CITIES: City[] = [
  { id: "bhubaneswar", name: "Bhubaneswar", slug: "bhubaneswar", gradient: "from-orange-500 to-amber-600" },
  { id: "mumbai", name: "Mumbai", slug: "mumbai", gradient: "from-blue-500 to-indigo-600" },
  { id: "delhi", name: "Delhi NCR", slug: "delhi", gradient: "from-red-500 to-pink-600" },
  { id: "bengaluru", name: "Bengaluru", slug: "bengaluru", gradient: "from-green-500 to-emerald-600" },
  { id: "hyderabad", name: "Hyderabad", slug: "hyderabad", gradient: "from-purple-500 to-violet-600" },
  { id: "chennai", name: "Chennai", slug: "chennai", gradient: "from-cyan-500 to-teal-600" },
  { id: "kolkata", name: "Kolkata", slug: "kolkata", gradient: "from-yellow-500 to-orange-600" },
  { id: "pune", name: "Pune", slug: "pune", gradient: "from-rose-500 to-red-600" },
  { id: "ahmedabad", name: "Ahmedabad", slug: "ahmedabad", gradient: "from-lime-500 to-green-600" },
];

// ── Seat Categories ────────────────────────────────────────────────

export const SEAT_CATEGORIES = {
  platinum: { name: "Platinum", color: "#A855F7", price: 5000 },
  gold: { name: "Gold", color: "#D9AA43", price: 3500 },
  silver: { name: "Silver", color: "#6B8CFF", price: 2000 },
  general: { name: "General", color: "#36B889", price: 800 },
} as const;

// ── Booking config ─────────────────────────────────────────────────

export const HOLD_TIMEOUT_MINUTES = 10;
export const MAX_SEATS_PER_BOOKING = 10;
export const CONVENIENCE_FEE_PERCENT = 3.5;
export const GST_PERCENT = 18;

// ── App ────────────────────────────────────────────────────────────

export const APP_NAME = "VENU";
export const APP_TAGLINE = "See it. Feel it. Book it.";
export const APP_DESCRIPTION = "Immersive 3D event discovery and ticket booking platform.";
