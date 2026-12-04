"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Logo from "@/components/shared/Logo";
import { useCityStore } from "@/stores/cityStore";
import { useAuthStore } from "@/stores/authStore";

const NAV_LINKS = [
  { label: "Movies", href: "/movies" },
  { label: "Sports", href: "/sports" },
  { label: "Theatre", href: "/theatre" },
  { label: "Concerts", href: "/concerts" },
  { label: "Events", href: "/events" },
  { label: "Upcoming", href: "/upcoming" },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  const selectedCity = useCityStore((s) => s.selectedCity);
  const { isAuthenticated, user } = useAuthStore();

  useEffect(() => {
    setMounted(true);
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const cityLabel = mounted && selectedCity ? selectedCity.name : "Bhubaneswar";

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        scrolled ? "glass-strong shadow-lg shadow-black/30" : "bg-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 lg:h-20">
          {/* Logo & Persistent City Selector */}
          <div className="flex items-center gap-4">
            <Link href="/" className="flex-shrink-0">
              <Logo />
            </Link>
            <Link
              href="/onboarding/location"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-border-subtle text-xs font-medium text-text-secondary hover:text-text-primary transition-colors"
              title="Change city"
            >
              <svg className="w-3.5 h-3.5 text-accent-coral" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <span>{cityLabel}</span>
            </Link>
          </div>

          {/* Desktop nav */}
          <div className="hidden lg:flex items-center gap-1">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="px-4 py-2 text-sm font-medium text-text-secondary hover:text-text-primary transition-colors rounded-lg hover:bg-white/5"
              >
                {link.label}
              </Link>
            ))}
          </div>

          {/* Right side */}
          <div className="flex items-center gap-3">
            {/* Search link */}
            <Link
              href="/search"
              aria-label="Search events and venues"
              className="p-2.5 rounded-xl hover:bg-white/5 transition-colors text-text-secondary hover:text-text-primary"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </Link>

            {/* Auth CTA or Account */}
            {mounted && isAuthenticated && user ? (
              <Link
                href="/account"
                className="hidden sm:inline-flex items-center gap-2 px-4 py-2 bg-bg-surface border border-border-default hover:border-border-strong text-text-primary text-sm font-medium rounded-xl transition-all"
              >
                <span className="w-6 h-6 rounded-full bg-gradient-to-br from-accent-coral to-accent-blue flex items-center justify-center text-xs font-bold text-white">
                  {user.name?.charAt(0).toUpperCase() || "V"}
                </span>
                <span className="max-w-[100px] truncate">{user.name || "Account"}</span>
              </Link>
            ) : (
              <Link
                href="/auth/login"
                className="hidden sm:inline-flex items-center px-5 py-2.5 bg-accent-coral hover:bg-accent-coral-hover text-white text-sm font-semibold rounded-xl transition-all duration-300 shadow-lg shadow-accent-coral/20"
              >
                Sign In
              </Link>
            )}

            {/* Mobile menu button */}
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle navigation menu"
              className="lg:hidden p-2.5 rounded-xl hover:bg-white/5 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {mobileOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="lg:hidden glass-strong border-t border-border-subtle">
          <div className="px-4 py-4 space-y-1">
            <Link
              href="/onboarding/location"
              className="flex items-center justify-between px-4 py-3 text-sm text-text-secondary hover:text-text-primary rounded-xl hover:bg-white/5 transition-colors"
              onClick={() => setMobileOpen(false)}
            >
              <span>City: {cityLabel}</span>
              <span className="text-accent-coral text-xs">Change</span>
            </Link>
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="block px-4 py-3 text-text-secondary hover:text-text-primary rounded-xl hover:bg-white/5 transition-colors"
                onClick={() => setMobileOpen(false)}
              >
                {link.label}
              </Link>
            ))}
            <Link
              href={mounted && isAuthenticated ? "/account" : "/auth/login"}
              className="block w-full text-center px-4 py-3 bg-accent-coral hover:bg-accent-coral-hover text-white font-semibold rounded-xl transition-colors mt-3"
              onClick={() => setMobileOpen(false)}
            >
              {mounted && isAuthenticated ? "My Account" : "Sign In"}
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}
