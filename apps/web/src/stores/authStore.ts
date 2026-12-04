// ═══════════════════════════════════════════════════════════════════
// VENU — Auth Store (Zustand)
// ═══════════════════════════════════════════════════════════════════

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { User } from "@/types";
import api, { setAccessToken, getAccessToken } from "@/lib/api";

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isPhoneVerified: boolean;

  // Actions
  login: (email: string, password: string) => Promise<void>;
  register: (data: { name: string; email: string; phone: string; password: string }) => Promise<void>;
  sendOtp: (phone: string) => Promise<void>;
  verifyOtp: (phone: string, otp: string) => Promise<void>;
  fetchUser: () => Promise<void>;
  logout: () => void;
  setUser: (user: User) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      isPhoneVerified: false,

      login: async (email, password) => {
        set({ isLoading: true });
        try {
          const res = await api.post<{ access_token: string; user: User }>("/auth/login", {
            email,
            password,
          });
          if (res.data) {
            setAccessToken(res.data.access_token);
            set({ user: res.data.user, isAuthenticated: true, isPhoneVerified: !!res.data.user.phone });
          }
        } finally {
          set({ isLoading: false });
        }
      },

      register: async (data) => {
        set({ isLoading: true });
        try {
          const res = await api.post<{ access_token: string; user: User }>("/auth/register", data);
          if (res.data) {
            setAccessToken(res.data.access_token);
            set({ user: res.data.user, isAuthenticated: true, isPhoneVerified: false });
          }
        } finally {
          set({ isLoading: false });
        }
      },

      sendOtp: async (phone) => {
        await api.post("/auth/otp/send", { phone });
      },

      verifyOtp: async (phone, otp) => {
        set({ isLoading: true });
        try {
          await api.post("/auth/otp/verify", { phone, otp });
          set({ isPhoneVerified: true });
        } finally {
          set({ isLoading: false });
        }
      },

      fetchUser: async () => {
        if (!getAccessToken()) return;
        set({ isLoading: true });
        try {
          const res = await api.get<User>("/auth/me");
          if (res.data) {
            set({ user: res.data, isAuthenticated: true, isPhoneVerified: !!res.data.phone });
          }
        } catch {
          set({ user: null, isAuthenticated: false });
          setAccessToken(null);
        } finally {
          set({ isLoading: false });
        }
      },

      logout: () => {
        setAccessToken(null);
        set({ user: null, isAuthenticated: false, isPhoneVerified: false });
        // Fire-and-forget server logout
        api.post("/auth/logout").catch(() => {});
      },

      setUser: (user) => set({ user }),
    }),
    {
      name: "venu-auth",
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
        isPhoneVerified: state.isPhoneVerified,
      }),
    },
  ),
);
