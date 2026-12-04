"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import Logo from "@/components/shared/Logo";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { useAuthStore } from "@/stores/authStore";
import { ApiError } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const { login, setDemoSession, setPendingPhone } = useAuthStore();

  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [googleStep, setGoogleStep] = useState(false);
  const [googlePhone, setGooglePhone] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(form.email.trim(), form.password);
      toast.success("Welcome back!");
      const returnTo =
        typeof window !== "undefined" ? sessionStorage.getItem("venu_return_to") : null;
      if (returnTo) {
        sessionStorage.removeItem("venu_return_to");
        router.push(returnTo);
      } else {
        router.push("/onboarding/location");
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setDemoSession(
          {
            id: "preview-user",
            name: form.email.split("@")[0] || "VENU Guest",
            email: form.email.trim(),
            phone: "+919876543210",
          },
          true,
        );
        toast("API offline — continuing login preview", { icon: "ℹ️" });
        router.push("/onboarding/location");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const cleanPhone = googlePhone.replace(/[\s\-()]/g, "");
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setError("Enter a valid 10-digit mobile number to verify your account.");
      return;
    }
    const formattedPhone = `+91${cleanPhone}`;
    setDemoSession(
      {
        id: "google-preview-user",
        name: "Google Member",
        email: "member@gmail.com",
        phone: formattedPhone,
      },
      false,
    );
    setPendingPhone(formattedPhone, "google-otp");
    toast.success(`OTP sent to ${formattedPhone}`);
    router.push("/auth/verify-phone");
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-accent-coral/5 rounded-full blur-[150px]" />
        <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-accent-blue/5 rounded-full blur-[150px]" />
      </div>

      <div className="relative w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/">
            <Logo className="justify-center" />
          </Link>
          <h1 className="mt-6 text-3xl font-bold font-[var(--font-display)]">Welcome back</h1>
          <p className="mt-2 text-text-secondary">Sign in to your account</p>
        </div>

        <div className="bg-bg-surface border border-border-subtle rounded-2xl p-8">
          {error && (
            <div className="mb-4 p-3 rounded-xl bg-error/10 border border-error/25 text-sm text-error">
              {error}
            </div>
          )}

          {!googleStep ? (
            <form onSubmit={handleSubmit} className="space-y-5">
              <Input
                label="Email Address"
                type="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />
              <div>
                <Input
                  label="Password"
                  type="password"
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  required
                />
                <div className="mt-2 text-right">
                  <Link href="/auth/forgot-password" className="text-xs text-accent-blue hover:underline">
                    Forgot password?
                  </Link>
                </div>
              </div>
              <Button type="submit" fullWidth loading={loading} size="lg">
                Sign In
              </Button>
            </form>
          ) : (
            <form onSubmit={handleGoogleSignIn} className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold">Mobile Verification Required</p>
                <button
                  type="button"
                  onClick={() => setGoogleStep(false)}
                  className="text-xs text-text-tertiary hover:text-text-primary"
                >
                  Back
                </button>
              </div>
              <p className="text-xs text-text-secondary">
                Link your mobile number to complete Google sign-in and unlock booking.
              </p>
              <div className="flex gap-2">
                <div className="flex items-center px-4 bg-bg-primary border border-border-default rounded-xl text-text-secondary text-sm min-w-[72px] justify-center">
                  +91
                </div>
                <Input
                  placeholder="9876543210"
                  value={googlePhone}
                  onChange={(e) => setGooglePhone(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" fullWidth size="md">
                Verify Mobile via OTP
              </Button>
            </form>
          )}

          <div className="my-6 flex items-center gap-4">
            <div className="flex-1 h-px bg-border-subtle" />
            <span className="text-xs text-text-tertiary">or</span>
            <div className="flex-1 h-px bg-border-subtle" />
          </div>

          <button
            type="button"
            onClick={() => setGoogleStep(true)}
            className="w-full flex items-center justify-center gap-3 px-6 py-3 bg-white/5 border border-border-default rounded-xl text-text-primary hover:bg-white/10 transition-colors font-medium"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            Continue with Google
          </button>
        </div>

        <p className="mt-6 text-center text-sm text-text-secondary">
          Don&apos;t have an account?{" "}
          <Link href="/auth/register" className="text-accent-coral hover:underline font-medium">
            Create one
          </Link>
        </p>
      </div>
    </main>
  );
}
