/** Event, category, and schedule domain types. */

export type EventCategorySlug = 'movies' | 'sports' | 'theatre' | 'concerts' | 'events';

export type EventPublishStatus =
  | 'DRAFT'
  | 'PUBLISHED'
  | 'CANCELLED'
  | 'COMPLETED'
  | 'ARCHIVED';

export type ScheduleStatus = 'SCHEDULED' | 'LIVE' | 'COMPLETED' | 'CANCELLED';

export interface EventCategoryDTO {
  id: string;
  name: string;
  slug: EventCategorySlug | string;
  description: string | null;
  icon: string | null;
  display_order: number;
}

export interface EventSummaryDTO {
  id: string;
  title: string;
  slug: string;
  short_description: string | null;
  cover_image_url: string | null;
  status: EventPublishStatus;
  category_id: string;
  venue_id: string | null;
  age_limit: number | null;
  language: string | null;
  duration_minutes: number | null;
  min_price_minor: number | null;
  max_price_minor: number | null;
  currency: string;
  tags: string[] | null;
  created_at: string;
  category_name?: string | null;
  category_slug?: string | null;
  venue_name?: string | null;
  venue_slug?: string | null;
  city_name?: string | null;
  next_schedule_id?: string | null;
  next_starts_at?: string | null;
  booking_opens_at?: string | null;
  is_upcoming?: boolean;
}

export interface EventDetailDTO extends EventSummaryDTO {
  description: string | null;
  gallery: string[] | null;
  published_at: string | null;
}

export interface EventScheduleDTO {
  id: string;
  event_id: string;
  venue_id: string;
  starts_at: string;
  ends_at: string | null;
  timezone: string;
  booking_opens_at: string | null;
  booking_closes_at: string | null;
  status: ScheduleStatus;
}
