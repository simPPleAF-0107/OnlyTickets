import { colors } from './colors';

export type SeatCategoryId = 'platinum' | 'gold' | 'silver' | 'general';

export interface SeatCategoryDefinition {
  readonly id: SeatCategoryId;
  readonly name: string;
  readonly label: string;
  readonly description: string;
  readonly color: string;
  readonly colorMuted: string;
  readonly priceRange: {
    readonly min: number;
    readonly max: number;
    readonly currency: string;
  };
  readonly sortOrder: number;
}

export const seatCategories: Record<SeatCategoryId, SeatCategoryDefinition> = {
  platinum: {
    id: 'platinum',
    name: 'Platinum',
    label: 'PLATINUM',
    description: 'Premium front-row experience with exclusive perks',
    color: colors.seat.platinum,
    colorMuted: colors.seat.platinumMuted,
    priceRange: { min: 5000, max: 25000, currency: 'INR' },
    sortOrder: 0,
  },
  gold: {
    id: 'gold',
    name: 'Gold',
    label: 'GOLD',
    description: 'Excellent views with prime center seating',
    color: colors.seat.gold,
    colorMuted: colors.seat.goldMuted,
    priceRange: { min: 2000, max: 8000, currency: 'INR' },
    sortOrder: 1,
  },
  silver: {
    id: 'silver',
    name: 'Silver',
    label: 'SILVER',
    description: 'Great value with clear sightlines',
    color: colors.seat.silver,
    colorMuted: colors.seat.silverMuted,
    priceRange: { min: 1000, max: 4000, currency: 'INR' },
    sortOrder: 2,
  },
  general: {
    id: 'general',
    name: 'General',
    label: 'GENERAL',
    description: 'Affordable entry for every fan',
    color: colors.seat.general,
    colorMuted: colors.seat.generalMuted,
    priceRange: { min: 500, max: 2000, currency: 'INR' },
    sortOrder: 3,
  },
} as const;

export type SeatVisualStatus =
  | 'available'
  | 'unavailable'
  | 'selected'
  | 'held'
  | 'accessible';

export const seatStatusColors: Record<SeatVisualStatus, string> = {
  available: colors.seat.general,
  unavailable: colors.seat.unavailable,
  selected: colors.seat.selected,
  held: colors.seat.held,
  accessible: colors.seat.accessible,
} as const;

/** Get the category definition by ID, or undefined if not found */
export function getSeatCategory(id: SeatCategoryId): SeatCategoryDefinition {
  return seatCategories[id];
}

/** Get all categories sorted by sort order */
export function getSortedCategories(): readonly SeatCategoryDefinition[] {
  return Object.values(seatCategories).sort((a, b) => a.sortOrder - b.sortOrder);
}
