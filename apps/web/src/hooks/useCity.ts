// ═══════════════════════════════════════════════════════════════════
// VENU — useCity Hook
// ═══════════════════════════════════════════════════════════════════

"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useCityStore } from "@/stores/cityStore";
import type { City } from "@/types";
import { POPULAR_CITIES } from "@/lib/constants";

/** Use in components that need city state. */
export function useCity() {
  const store = useCityStore();

  const selectCity = (city: City) => {
    store.setCity(city);
  };

  const selectCityBySlug = (slug: string) => {
    const city = POPULAR_CITIES.find((c) => c.slug === slug);
    if (city) store.setCity(city);
  };

  return {
    ...store,
    selectCity,
    selectCityBySlug,
  };
}

/** Redirect to location selection if no city selected. */
export function useRequireCity(redirectTo = "/onboarding/location") {
  const { selectedCity } = useCityStore();
  const router = useRouter();

  useEffect(() => {
    if (!selectedCity) {
      router.replace(redirectTo);
    }
  }, [selectedCity, router, redirectTo]);

  return { selectedCity };
}
