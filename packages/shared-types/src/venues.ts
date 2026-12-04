/** 3D venue, section, seat coordinate, and seat map types. */

export interface Vector3DTO {
  x: number;
  y: number;
  z: number;
}

export type VenueArchetype =
  | 'CINEMA'
  | 'STADIUM'
  | 'THEATRE'
  | 'CONCERT_HALL'
  | 'ARENA'
  | 'OUTDOOR';

export type SeatInventoryStatus = 'AVAILABLE' | 'HELD' | 'SOLD' | 'BLOCKED';

export interface VenueSummaryDTO {
  id: string;
  name: string;
  slug: string;
  city_id: string;
  address: string | null;
  venue_type: VenueArchetype;
  total_capacity: number | null;
  description: string | null;
  facilities: string[] | null;
  images: string[] | null;
}

export interface SeatMapSectionDTO {
  id: string;
  name: string;
  section_code: string;
  color: string;
  available_count: number;
  starting_price_minor: number;
}

export interface SeatMapSeatDTO {
  id: string;
  inventory_id: string;
  section_id: string;
  section_code?: string;
  section_name?: string;
  row: string;
  number: string;
  position: Vector3DTO;
  rotation: Vector3DTO;
  eye_height: number;
  view_target: Vector3DTO | null;
  status: SeatInventoryStatus;
  category_id: string;
  category_color: string;
  category_name: string;
  price_minor: number;
  is_accessible: boolean;
}

export interface SeatMapDTO {
  schedule_id: string;
  event_id?: string;
  event_title?: string | null;
  event_slug?: string | null;
  starts_at?: string | null;
  venue_id: string;
  venue_name?: string | null;
  venue_type?: VenueArchetype;
  configuration_id: string | null;
  stage_configuration?: Record<string, unknown> | null;
  environment_settings?: Record<string, unknown> | null;
  sections: SeatMapSectionDTO[];
  seats: SeatMapSeatDTO[];
  total_seats: number;
  available_seats: number;
}
