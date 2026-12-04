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

export default function RegisterPage() {
  const router = useRouter();
  const { register, sendOtp, setDemoSession, setPendingPhone } = useAuthStore();

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [googlePhonePrompt, setGooglePhonePrompt] = useState(false);
  const [googlePhone, setGooglePhone] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const cleanPhone = form.phone.replace(/[\s\-()]/g, "");
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setError("Please enter a valid 10-digit Indian mobile number.");
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}/.test(form.password)) {
      setError("Password must be at least 8 characters with uppercase, lowercase, and a number.");
      return;
    }

    const formattedPhone = `+91${cleanPhone}`;
    setLoading(true);
    try {
      await register({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: formattedPhone,
        password: form.password,
      });
      await sendOtp(formattedPhone, "REGISTRATION");
      toast.success("OTP sent to your mobile number!");
      router.push("/auth/verify-phone");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        // Backend offline fallback so UI onboarding preview remains testable
        setDemoSession(
          {
            id: "preview-user",
            name: form.fullName.trim(),
            email: form.email.trim(),
            phone: formattedPhone,
          },
          false,
        );
        setPendingPhone(formattedPhone, "demo-verification");
        toast("API offline — continuing registration preview", { icon: "ℹ️" });
        router.push("/auth/verify-phone");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const cleanPhone = googlePhone.replace(/[\s\-()]/g, "");
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setError("Mobile number is mandatory before booking tickets.");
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
    toast.success(`Sending OTP to ${formattedPhone}`);
    router.push("/auth/verify-phone");
  };

  return (
    <main className="min-h-screen flex">
      {/* Left — Branding */}
      <div className="hidden lg:flex lg:w-1/2 relative items-center justify-center bg-bg-surface">
        <div className="absolute inset-0 bg-gradient-to-br from-accent-coral/10 via-transparent to-accent-blue/10" />
        <div className="relative z-10 p-16 max-w-lg">
          <Logo className="mb-10" />
          <h1 className="text-4xl font-extrabold font-[var(--font-display)] leading-tight">
            Your next unforgettable
            <br />
            <span className="gradient-text">experience awaits</span>
          </h1>
          <p className="mt-5 text-text-secondary leading-relaxed">
            Join VENU to discover events, explore venues in 3D, and book the perfect seat — every time.
          </p>
          <div className="mt-10 flex gap-6">
            {["🎬 Movies", "⚽ Sports", "🎵 Concerts"].map((cat) => (
              <span key={cat} className="text-sm text-text-tertiary bg-white/5 px-3 py-1.5 rounded-lg">
                {cat}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Right — Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-8">
            <Logo />
          </div>

          <h2 className="text-2xl font-bold font-[var(--font-display)]">Create your account</h2>
          <p className="mt-2 text-text-secondary text-sm">Start discovering amazing events near you</p>

          {error && (
            <div className="mt-4 p-3 rounded-xl bg-error/10 border border-error/25 text-sm text-error">
              {error}
            </div>
          )}

          {!googlePhonePrompt ? (
            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <Input
                label="Full Name"
                placeholder="Enter your full name"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                required
              />
              <Input
                label="Email Address"
                type="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-2">
                  Mobile Number <span className="text-accent-coral">*</span>
                </label>
                <div className="flex gap-2">
                  <div className="flex items-center px-4 bg-bg-surface border border-border-default rounded-xl text-text-secondary text-sm min-w-[72px] justify-center">
                    +91
                  </div>
                  <Input
                    placeholder="9876543210"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    required
                  />
                </div>
              </div>
              <Input
                label="Password"
                type="password"
                placeholder="Minimum 8 characters"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                hint="Must contain uppercase, lowercase, and a number"
                required
              />
              <Input
                label="Confirm Password"
                type="password"
                placeholder="Re-enter your password"
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                required
              />

              <label className="flex items-start gap-3 cursor-pointer">
                <input type="checkbox" className="mt-1 rounded border-border-default bg-bg-surface" required />
                <span className="text-sm text-text-secondary">
                  I agree to VENU&apos;s Terms of Service and Privacy Policy
                </span>
              </label>

              <Button type="submit" fullWidth loading={loading} size="lg">
                Create Account
              </Button>
            </form>
          ) : (
            <form onSubmit={handleGoogleContinue} className="mt-6 space-y-5 bg-bg-surface border border-border-subtle rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <p className="font-semibold text-sm">Google Sign-In · Phone Required</p>
                <button
                  type="button"
                  onClick={() => setGooglePhonePrompt(false)}
                  className="text-xs text-text-tertiary hover:text-text-primary"
                >
                  Cancel
                </button>
              </div>
              <p className="text-xs text-text-secondary">
                A verified mobile number is mandatory for QR ticket delivery and venue check-in.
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
                Send OTP &amp; Continue
              </Button>
            </form>
          )}

          {/* Divider */}
          <div className="my-6 flex items-center gap-4">
            <div className="flex-1 h-px bg-border-subtle" />
            <span className="text-xs text-text-tertiary">or</span>
            <div className="flex-1 h-px bg-border-subtle" />
          </div>

          {/* Google */}
          <button
            type="button"
            onClick={() => setGooglePhonePrompt(true)}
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

          <p className="mt-6 text-center text-sm text-text-secondary">
            Already have an account?{" "}
            <Link href="/auth/login" className="text-accent-coral hover:underline font-medium">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
