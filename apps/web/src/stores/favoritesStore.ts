import { create } from "zustand";
import { persist } from "zustand/middleware";

interface FavoritesState {
  savedSlugs: string[];
  toggleFavorite: (slug: string) => boolean;
  isSaved: (slug: string) => boolean;
}

export const useFavoritesStore = create<FavoritesState>()(
  persist(
    (set, get) => ({
      savedSlugs: ["ar-rahman-live"],

      toggleFavorite: (slug) => {
        const exists = get().savedSlugs.includes(slug);
        set((state) => ({
          savedSlugs: exists
            ? state.savedSlugs.filter((s) => s !== slug)
            : [...state.savedSlugs, slug],
        }));
        return !exists;
      },

      isSaved: (slug) => get().savedSlugs.includes(slug),
    }),
    { name: "onlytickets-favorites" },
  ),
);
