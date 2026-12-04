// ═══════════════════════════════════════════════════════════════════
// VENU — City Store (Zustand)
// ═══════════════════════════════════════════════════════════════════

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { City } from "@/types";

interface CityState {
  selectedCity: City | null;
  isLocationPermissionGranted: boolean;

  // Actions
  setCity: (city: City) => void;
  clearCity: () => void;
  setLocationPermission: (granted: boolean) => void;
}

export const useCityStore = create<CityState>()(
  persist(
    (set) => ({
      selectedCity: null,
      isLocationPermissionGranted: false,

      setCity: (city) => set({ selectedCity: city }),
      clearCity: () => set({ selectedCity: null }),
      setLocationPermission: (granted) => set({ isLocationPermissionGranted: granted }),
    }),
    {
      name: "venu-city",
    },
  ),
);
