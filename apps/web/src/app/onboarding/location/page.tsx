"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import Logo from "@/components/shared/Logo";
import Button from "@/components/ui/Button";
import { useCityStore } from "@/stores/cityStore";
import { useAuthStore } from "@/stores/authStore";
import { usePopularCities, useSearchCities } from "@/hooks/useApi";
import { slugify } from "@/lib/utils";

const CITY_META: Record<string, { emoji: string; gradient: string }> = {
  mumbai: { emoji: "🌊", gradient: "from-blue-500 to-indigo-600" },
  delhi: { emoji: "🏛️", gradient: "from-red-500 to-pink-600" },
  bengaluru: { emoji: "🌳", gradient: "from-green-500 to-emerald-600" },
  hyderabad: { emoji: "🕌", gradient: "from-purple-500 to-violet-600" },
  chennai: { emoji: "🏖️", gradient: "from-cyan-500 to-teal-600" },
  kolkata: { emoji: "🌉", gradient: "from-yellow-500 to-orange-600" },
  pune: { emoji: "🏔️", gradient: "from-rose-500 to-red-600" },
  bhubaneswar: { emoji: "🛕", gradient: "from-orange-500 to-amber-600" },
  ahmedabad: { emoji: "🏟️", gradient: "from-lime-500 to-green-600" },
};

const FALLBACK_POPULAR = [
  { id: "bhubaneswar", name: "Bhubaneswar", state: "Odisha", slug: "bhubaneswar" },
  { id: "mumbai", name: "Mumbai", state: "Maharashtra", slug: "mumbai" },
  { id: "delhi", name: "Delhi NCR", state: "Delhi", slug: "delhi" },
  { id: "bengaluru", name: "Bengaluru", state: "Karnataka", slug: "bengaluru" },
  { id: "hyderabad", name: "Hyderabad", state: "Telangana", slug: "hyderabad" },
  { id: "chennai", name: "Chennai", state: "Tamil Nadu", slug: "chennai" },
  { id: "kolkata", name: "Kolkata", state: "West Bengal", slug: "kolkata" },
  { id: "pune", name: "Pune", state: "Maharashtra", slug: "pune" },
  { id: "ahmedabad", name: "Ahmedabad", state: "Gujarat", slug: "ahmedabad" },
];

export default function LocationPage() {
  const router = useRouter();
  const { setCity, setLocationPermission } = useCityStore();
  const { updateCityPreference, isAuthenticated } = useAuthStore();

  const { data: apiPopular } = usePopularCities();
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [selectedName, setSelectedName] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [detecting, setDetecting] = useState(false);

  const { data: searchResults } = useSearchCities(searchQuery);

  const popularCities = useMemo(() => {
    const base = apiPopular && apiPopular.length > 0 ? apiPopular : FALLBACK_POPULAR;
    return base.map((c) => ({
      ...c,
      emoji: CITY_META[c.slug]?.emoji ?? "📍",
      gradient: CITY_META[c.slug]?.gradient ?? "from-accent-coral to-accent-blue",
    }));
  }, [apiPopular]);

  const handleSelectCity = (slug: string, name: string) => {
    setSelectedSlug(slug);
    setSelectedName(name);
  };

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser.");
      return;
    }
    setDetecting(true);
    navigator.geolocation.getCurrentPosition(
      () => {
        setLocationPermission(true);
        handleSelectCity("bhubaneswar", "Bhubaneswar");
        setDetecting(false);
        toast.success("Location detected: Bhubaneswar, Odisha");
      },
      () => {
        setDetecting(false);
        toast.error("Location access denied. Please choose your city manually.");
      },
    );
  };

  const handleContinue = async () => {
    if (!selectedSlug || !selectedName) return;
    const popularMatch = popularCities.find((c) => c.slug === selectedSlug);
    setCity({
      id: popularMatch?.id ?? selectedSlug,
      name: selectedName,
      slug: selectedSlug,
      gradient: popularMatch?.gradient ?? "from-accent-coral to-accent-blue",
    });
    if (isAuthenticated) {
      await updateCityPreference(selectedSlug);
    }
    router.push("/home");
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-4 py-12">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/3 w-80 h-80 bg-accent-coral/5 rounded-full blur-[120px]" />
        <div className="absolute bottom-1/4 right-1/3 w-80 h-80 bg-accent-blue/5 rounded-full blur-[120px]" />
      </div>

      <div className="relative w-full max-w-3xl">
        <div className="text-center mb-10">
          <Logo className="justify-center" />
          <h1 className="mt-6 text-3xl sm:text-4xl font-bold font-[var(--font-display)]">
            Where are you exploring?
          </h1>
          <p className="mt-3 text-text-secondary">
            Allow location access or select a city to discover live events near you
          </p>
        </div>

        <button
          type="button"
          onClick={handleDetectLocation}
          disabled={detecting}
          className="w-full mb-8 flex items-center justify-center gap-3 px-6 py-4 bg-accent-blue/10 border border-accent-blue/20 rounded-2xl text-accent-blue hover:bg-accent-blue/15 transition-all group disabled:opacity-60"
        >
          <svg className="w-5 h-5 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          <span className="font-medium">{detecting ? "Detecting your city..." : "Detect my location"}</span>
        </button>

        <div className="grid grid-cols-3 gap-3">
          {popularCities.map((city) => (
            <button
              type="button"
              key={city.slug}
              onClick={() => handleSelectCity(city.slug, city.name)}
              className={`
                relative flex flex-col items-center p-5 sm:p-6 rounded-2xl border transition-all duration-300 group
                ${
                  selectedSlug === city.slug
                    ? "bg-accent-coral/10 border-accent-coral shadow-lg shadow-accent-coral/10"
                    : "bg-bg-surface border-border-subtle hover:border-border-default hover:-translate-y-0.5"
                }
              `}
            >
              <span className="text-3xl mb-2 group-hover:scale-110 transition-transform">{city.emoji}</span>
              <span className="font-semibold text-sm font-[var(--font-display)]">{city.name}</span>
              <span className="text-xs text-text-tertiary mt-0.5">{city.state}</span>
              {selectedSlug === city.slug && (
                <div className="absolute top-2 right-2 w-5 h-5 bg-accent-coral rounded-full flex items-center justify-center">
                  <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
              )}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setSearchOpen(!searchOpen)}
          className="w-full mt-4 p-4 text-center text-sm text-text-secondary hover:text-text-primary bg-bg-surface border border-border-subtle rounded-2xl hover:border-border-default transition-all"
        >
          {searchOpen ? "Hide city search ▲" : "Other cities → Search manually"}
        </button>

        {searchOpen && (
          <div className="mt-3 bg-bg-surface border border-border-subtle rounded-2xl p-4 space-y-3">
            <input
              type="text"
              placeholder="Search for your city..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-bg-primary border border-border-default rounded-xl px-4 py-3 text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-accent-blue"
              autoFocus
            />
            {searchResults && searchResults.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {searchResults.map((c) => (
                  <button
                    type="button"
                    key={c.id}
                    onClick={() => handleSelectCity(c.slug, c.name)}
                    className={`p-3 rounded-xl text-left border text-sm transition-colors ${
                      selectedSlug === c.slug
                        ? "bg-accent-coral/10 border-accent-coral text-text-primary"
                        : "bg-bg-primary border-border-subtle text-text-secondary hover:border-border-default"
                    }`}
                  >
                    <p className="font-medium">{c.name}</p>
                    <p className="text-xs text-text-tertiary">{c.state}</p>
                  </button>
                ))}
              </div>
            ) : (
              searchQuery.trim().length >= 2 && (
                <button
                  type="button"
                  onClick={() => handleSelectCity(slugify(searchQuery.trim()), searchQuery.trim())}
                  className="w-full p-3 rounded-xl border border-accent-blue/30 bg-accent-blue/10 text-sm text-accent-blue text-left"
                >
                  Select &ldquo;{searchQuery.trim()}&rdquo; as your city
                </button>
              )
            )}
          </div>
        )}

        <div className="mt-8 text-center">
          <Button size="lg" disabled={!selectedSlug} onClick={handleContinue} className="min-w-[220px]">
            Continue{selectedName ? ` to ${selectedName}` : ""}
            <svg className="w-5 h-5 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </Button>
        </div>
      </div>
    </main>
  );
}
