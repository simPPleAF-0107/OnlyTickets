// ═══════════════════════════════════════════════════════════════════
// VENU — useAuth Hook
// ═══════════════════════════════════════════════════════════════════

"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/authStore";

/** Use in components that need auth state. Auto-fetches user on mount. */
export function useAuth() {
  const store = useAuthStore();

  useEffect(() => {
    if (!store.user && !store.isLoading) {
      store.fetchUser();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return store;
}

/** Redirect to login if not authenticated. */
export function useRequireAuth(redirectTo = "/auth/login") {
  const { isAuthenticated, isLoading, user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace(redirectTo);
    }
  }, [isAuthenticated, isLoading, router, redirectTo]);

  return { user, isAuthenticated, isLoading };
}

/** Redirect to home if already authenticated. */
export function useRedirectIfAuth(redirectTo = "/home") {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace(redirectTo);
    }
  }, [isAuthenticated, isLoading, router, redirectTo]);
}
