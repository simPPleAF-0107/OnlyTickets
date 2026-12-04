// ═══════════════════════════════════════════════════════════════════
// VENU — Auth Store (Zustand)
// ═══════════════════════════════════════════════════════════════════

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { User } from "@/types";
import api, { setAccessToken, getAccessToken } from "@/lib/api";

interface ApiUser {
  id: string;
  full_name: string;
  email: string | null;
  phone_number: string | null;
  avatar_url: string | null;
  is_phone_verified?: boolean;
}

function mapApiUser(raw: ApiUser): User {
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

  // Actions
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
  logout: () => void;
  setUser: (user: User) => void;
  setDemoSession: (user: User, phoneVerified?: boolean) => void;
  setPendingPhone: (phone: string, verificationId?: string | null) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      isPhoneVerified: false,
      pendingPhone: null,
      pendingVerificationId: null,

      login: async (email, password) => {
        set({ isLoading: true });
        try {
          const res = await api.post<{
            user: ApiUser;
            tokens: { access_token: string; refresh_token: string; expires_in: number };
          }>("/auth/login", { email, password });
          if (res.data) {
            setAccessToken(res.data.tokens.access_token);
            set({
              user: mapApiUser(res.data.user),
              isAuthenticated: true,
              isPhoneVerified: Boolean(res.data.user.is_phone_verified),
            });
          }
        } finally {
          set({ isLoading: false });
        }
      },

      register: async (data) => {
        set({ isLoading: true });
        try {
          const res = await api.post<ApiUser>("/auth/register", {
            full_name: data.fullName,
            email: data.email,
            phone_number: data.phone,
            password: data.password,
          });
          if (res.data) {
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
        const res = await api.post<{ verification_id: string; expires_in: number }>(
          "/auth/otp/send",
          { phone_number: phoneNumber, purpose },
        );
        const verificationId = res.data?.verification_id ?? "";
        set({ pendingPhone: phoneNumber, pendingVerificationId: verificationId || null });
        return verificationId;
      },

      verifyOtp: async (verificationId, otp) => {
        set({ isLoading: true });
        try {
          await api.post("/auth/otp/verify", { verification_id: verificationId, otp });
          set({ isPhoneVerified: true, pendingVerificationId: null });
        } finally {
          set({ isLoading: false });
        }
      },

      fetchUser: async () => {
        if (!getAccessToken()) return;
        set({ isLoading: true });
        try {
          const res = await api.get<ApiUser>("/auth/me");
          if (res.data) {
            set({
              user: mapApiUser(res.data),
              isAuthenticated: true,
              isPhoneVerified: Boolean(res.data.is_phone_verified),
            });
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
        set({
          user: null,
          isAuthenticated: false,
          isPhoneVerified: false,
          pendingPhone: null,
          pendingVerificationId: null,
        });
        api.post("/auth/logout").catch(() => {});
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
