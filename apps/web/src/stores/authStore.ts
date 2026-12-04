// ═══════════════════════════════════════════════════════════════════
// OnlyTickets (VENU) — Auth Store (Zustand)
// ═══════════════════════════════════════════════════════════════════

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AuthUser } from "@venu/shared-types";
import type { User } from "@/types";
import { venuApi, setAccessToken, getAccessToken } from "@/lib/api";

function mapApiUser(raw: AuthUser): User {
  return {
    id: raw.id,
    name: raw.full_name,
    email: raw.email ?? "",
    phone: raw.phone_number ?? "",
    avatar: raw.avatar_url ?? undefined,
  };
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isPhoneVerified: boolean;
  pendingPhone: string | null;
  pendingVerificationId: string | null;

  login: (email: string, password: string) => Promise<void>;
  register: (data: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
  }) => Promise<void>;
  sendOtp: (phoneNumber: string, purpose?: "REGISTRATION" | "LOGIN" | "RESET") => Promise<string>;
  verifyOtp: (verificationId: string, otp: string) => Promise<void>;
  fetchUser: () => Promise<void>;
  updateCityPreference: (citySlugOrId: string) => Promise<void>;
  logout: () => void;
  setUser: (user: User) => void;
  setDemoSession: (user: User, phoneVerified?: boolean) => void;
  setPendingPhone: (phone: string, verificationId?: string | null) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      isPhoneVerified: false,
      pendingPhone: null,
      pendingVerificationId: null,

      login: async (email, password) => {
        set({ isLoading: true });
        try {
          const res = await venuApi.auth.login({ email, password });
          if (res.data) {
            setAccessToken(res.data.tokens.access_token);
            set({
              user: mapApiUser(res.data.user),
              isAuthenticated: true,
              isPhoneVerified: Boolean(res.data.user.is_phone_verified),
              pendingPhone: res.data.user.phone_number ?? null,
            });
          }
        } finally {
          set({ isLoading: false });
        }
      },

      register: async (data) => {
        set({ isLoading: true });
        try {
          const res = await venuApi.auth.register({
            full_name: data.fullName,
            email: data.email,
            phone_number: data.phone,
            password: data.password,
          });
          if (res.data) {
            if (res.data.tokens?.access_token) {
              setAccessToken(res.data.tokens.access_token);
            }
            set({
              user: mapApiUser(res.data),
              isAuthenticated: true,
              isPhoneVerified: Boolean(res.data.is_phone_verified),
              pendingPhone: res.data.phone_number ?? data.phone,
            });
          }
        } finally {
          set({ isLoading: false });
        }
      },

      sendOtp: async (phoneNumber, purpose = "REGISTRATION") => {
        const res = await venuApi.auth.sendOtp({
          phone_number: phoneNumber,
          purpose,
        });
        const verificationId = res.data?.verification_id ?? "";
        set({ pendingPhone: phoneNumber, pendingVerificationId: verificationId || null });
        return verificationId;
      },

      verifyOtp: async (verificationId, otp) => {
        set({ isLoading: true });
        try {
          const res = await venuApi.auth.verifyOtp({
            verification_id: verificationId,
            otp,
          });
          if (res.data?.tokens?.access_token) {
            setAccessToken(res.data.tokens.access_token);
          }
          set({
            isPhoneVerified: true,
            pendingVerificationId: null,
            ...(res.data?.user ? { user: mapApiUser(res.data.user), isAuthenticated: true } : {}),
          });
        } finally {
          set({ isLoading: false });
        }
      },

      fetchUser: async () => {
        if (!getAccessToken()) return;
        set({ isLoading: true });
        try {
          const res = await venuApi.auth.me();
          if (res.data) {
            set({
              user: mapApiUser(res.data),
              isAuthenticated: true,
              isPhoneVerified: Boolean(res.data.is_phone_verified),
            });
          }
        } catch {
          set({ user: null, isAuthenticated: false, isPhoneVerified: false });
          setAccessToken(null);
        } finally {
          set({ isLoading: false });
        }
      },

      updateCityPreference: async (citySlugOrId) => {
        if (!getAccessToken() || !get().isAuthenticated) return;
        await venuApi.auth.updateCity(citySlugOrId).catch(() => {});
      },

      logout: () => {
        setAccessToken(null);
        set({
          user: null,
          isAuthenticated: false,
          isPhoneVerified: false,
          pendingPhone: null,
          pendingVerificationId: null,
        });
        venuApi.auth.logout().catch(() => {});
      },

      setUser: (user) => set({ user }),

      setDemoSession: (user, phoneVerified = false) =>
        set({
          user,
          isAuthenticated: true,
          isPhoneVerified: phoneVerified,
          pendingPhone: user.phone || null,
        }),

      setPendingPhone: (phone, verificationId = null) =>
        set({ pendingPhone: phone, pendingVerificationId: verificationId }),
    }),
    {
      name: "venu-auth",
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
        isPhoneVerified: state.isPhoneVerified,
        pendingPhone: state.pendingPhone,
        pendingVerificationId: state.pendingVerificationId,
      }),
    },
  ),
);
