"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { venuApi, getAccessToken } from "@/lib/api";

export function usePopularCities() {
  return useQuery({
    queryKey: ["cities", "popular"],
    queryFn: async () => (await venuApi.cities.popular()).data ?? [],
  });
}

export function useSearchCities(q: string) {
  return useQuery({
    queryKey: ["cities", "search", q],
    queryFn: async () => (await venuApi.cities.search(q)).data ?? [],
    enabled: q.trim().length >= 1,
  });
}

export function useEvents(filters?: {
  city_id?: string;
  category?: string;
  q?: string;
  language?: string;
  upcoming?: boolean;
  sort?: "date" | "price" | "name";
}) {
  return useQuery({
    queryKey: ["events", filters],
    queryFn: async () => (await venuApi.events.list(filters)).data ?? [],
  });
}

export function useFeaturedEvents(cityId?: string) {
  return useQuery({
    queryKey: ["events", "featured", cityId],
    queryFn: async () => (await venuApi.events.featured(cityId)).data ?? [],
  });
}

export function useUpcomingEvents(cityId?: string) {
  return useQuery({
    queryKey: ["events", "upcoming", cityId],
    queryFn: async () => (await venuApi.events.upcoming(cityId)).data ?? [],
  });
}

export function useEventDetail(slugOrId: string) {
  return useQuery({
    queryKey: ["events", "detail", slugOrId],
    queryFn: async () => (await venuApi.events.get(slugOrId)).data ?? null,
    enabled: Boolean(slugOrId),
  });
}

export function useEventSchedules(slugOrId: string) {
  return useQuery({
    queryKey: ["events", "schedules", slugOrId],
    queryFn: async () => (await venuApi.events.schedules(slugOrId)).data ?? [],
    enabled: Boolean(slugOrId),
  });
}

export function useVenues() {
  return useQuery({
    queryKey: ["venues"],
    queryFn: async () => (await venuApi.venues.list()).data ?? [],
  });
}

export function useVenueDetail(venueIdOrSlug: string) {
  return useQuery({
    queryKey: ["venues", "detail", venueIdOrSlug],
    queryFn: async () => (await venuApi.venues.get(venueIdOrSlug)).data ?? null,
    enabled: Boolean(venueIdOrSlug),
  });
}

export function useVenueSections(venueIdOrSlug: string) {
  return useQuery({
    queryKey: ["venues", "sections", venueIdOrSlug],
    queryFn: async () => (await venuApi.venues.sections(venueIdOrSlug)).data ?? [],
    enabled: Boolean(venueIdOrSlug),
  });
}

export function useSeatMap(scheduleId: string) {
  return useQuery({
    queryKey: ["schedules", "seat-map", scheduleId],
    queryFn: async () => (await venuApi.venues.seatMap(scheduleId)).data ?? null,
    enabled: Boolean(scheduleId),
    staleTime: 10 * 1000,
  });
}

export function useUserBookings() {
  return useQuery({
    queryKey: ["bookings", "list"],
    queryFn: async () => (await venuApi.bookings.list()).data ?? [],
    enabled: typeof window !== "undefined" && Boolean(getAccessToken()),
  });
}

export function useBookingDetail(bookingIdOrRef: string) {
  return useQuery({
    queryKey: ["bookings", "detail", bookingIdOrRef],
    queryFn: async () => (await venuApi.bookings.get(bookingIdOrRef)).data ?? null,
    enabled:
      Boolean(bookingIdOrRef) &&
      typeof window !== "undefined" &&
      Boolean(getAccessToken()),
  });
}

export function useFavorites() {
  return useQuery({
    queryKey: ["favorites"],
    queryFn: async () => (await venuApi.favorites.list()).data ?? [],
    enabled: typeof window !== "undefined" && Boolean(getAccessToken()),
  });
}

export function useToggleFavorite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ slugOrId, saved }: { slugOrId: string; saved: boolean }) =>
      saved ? venuApi.favorites.remove(slugOrId) : venuApi.favorites.add(slugOrId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["favorites"] });
    },
  });
}
