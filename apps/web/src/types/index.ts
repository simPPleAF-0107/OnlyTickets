// ============================================
// VENU — Core Type Definitions
// ============================================

export type Category = 'movies' | 'sports' | 'theatre' | 'concerts' | 'events';

export interface City {
  id: string;
  name: string;
  slug: string;
  gradient: string;
  image?: string;
}

export interface User {
  id: string;
  email: string;
  phone: string;
  name: string;
  avatar?: string;
  city?: City;
}

export interface Event {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: Category;
  coverImage: string;
  thumbnailImage: string;
  venue: Venue;
  dates: EventSchedule[];
  priceRange: { min: number; max: number };
  duration: string;
  language: string;
  ageLimit?: string;
  tags: string[];
  isFeatured: boolean;
  isTrending: boolean;
}

export interface EventSchedule {
  id: string;
  eventId: string;
  date: string;
  time: string;
  venueId: string;
  status: 'available' | 'fast-filling' | 'sold-out';
}

export interface Venue {
  id: string;
  slug: string;
  name: string;
  address: string;
  city: string;
  image?: string;
  capacity: number;
  sections: VenueSection[];
}

export interface VenueSection {
  id: string;
  name: string;
  category: SeatCategory;
  color: string;
  price: number;
  rows: number;
  seatsPerRow: number;
}

export type SeatCategory = 'platinum' | 'gold' | 'silver' | 'general';

export type SeatStatus = 'available' | 'selected' | 'booked' | 'blocked';

export interface Seat {
  id: string;
  sectionId: string;
  row: number;
  number: number;
  category: SeatCategory;
  status: SeatStatus;
  price: number;
  position: { x: number; y: number; z: number };
}

export interface Booking {
  id: string;
  referenceId: string;
  event: Event;
  schedule: EventSchedule;
  seats: Seat[];
  subtotal: number;
  fees: number;
  taxes: number;
  total: number;
  status: 'confirmed' | 'cancelled' | 'pending';
  createdAt: string;
  qrCode?: string;
}

export interface BookingSummary {
  seats: Seat[];
  subtotal: number;
  convenienceFee: number;
  gst: number;
  total: number;
}

// Component prop helpers
export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface CategoryItem {
  id: Category;
  label: string;
  icon: string;
  gradient: string;
}
