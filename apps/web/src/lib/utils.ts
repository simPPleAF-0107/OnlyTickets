// ═══════════════════════════════════════════════════════════════════
// VENU — Utility Functions
// ═══════════════════════════════════════════════════════════════════

import { clsx, type ClassValue } from "clsx";

/** Merge Tailwind classes safely (drop-in for shadcn pattern). */
export function cn(...inputs: ClassValue[]) {
  // Without tailwind-merge we just use clsx; add twMerge later if needed.
  return clsx(inputs);
}

/** Format currency in Indian Rupees (₹). */
export function formatCurrency(paise: number): string {
  const rupees = paise / 100;
  return `₹${rupees.toLocaleString("en-IN")}`;
}

/** Format display price (already in rupees, integer). */
export function formatPrice(rupees: number): string {
  return `₹${rupees.toLocaleString("en-IN")}`;
}

/** Format date — "Sat, Dec 15, 2026" */
export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Format time — "7:00 PM" */
export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

/** Format relative time — "2 hours ago", "in 3 days" */
export function formatRelativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const absMs = Math.abs(diff);
  const future = diff < 0;

  const seconds = Math.floor(absMs / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  let label: string;
  if (days > 0) label = `${days}d`;
  else if (hours > 0) label = `${hours}h`;
  else if (minutes > 0) label = `${minutes}m`;
  else label = "just now";

  if (label === "just now") return label;
  return future ? `in ${label}` : `${label} ago`;
}

/** Truncate text to N chars with "..." */
export function truncate(text: string, length: number): string {
  if (text.length <= length) return text;
  return text.slice(0, length).trimEnd() + "…";
}

/** Generate a slug from text */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

/** Delay for async operations */
export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Generate placeholder initials from name */
export function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}
