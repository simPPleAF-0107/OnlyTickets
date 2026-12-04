"use client";

import { useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import Logo from "@/components/shared/Logo";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitted(true);
    toast.success("Password reset instructions sent if the account exists.");
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <div className="relative w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/">
            <Logo className="justify-center" />
          </Link>
          <h1 className="mt-6 text-2xl font-bold font-[var(--font-display)]">Reset your password</h1>
          <p className="mt-2 text-text-secondary text-sm">
            Enter your registered email address and we&apos;ll send recovery steps.
          </p>
        </div>

        <div className="bg-bg-surface border border-border-subtle rounded-2xl p-8">
          {submitted ? (
            <div className="text-center space-y-4">
              <div className="text-4xl">✉️</div>
              <h2 className="font-bold text-lg">Check your inbox</h2>
              <p className="text-sm text-text-secondary">
                If <span className="text-text-primary font-medium">{email}</span> is registered, you will receive a password reset link shortly.
              </p>
              <Link href="/auth/login" className="block pt-2">
                <Button fullWidth>Back to Sign In</Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <Input
                label="Email Address"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <Button type="submit" fullWidth size="lg">
                Send Reset Link
              </Button>
            </form>
          )}
        </div>

        <p className="mt-6 text-center text-sm text-text-secondary">
          Remembered your password?{" "}
          <Link href="/auth/login" className="text-accent-coral hover:underline font-medium">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
