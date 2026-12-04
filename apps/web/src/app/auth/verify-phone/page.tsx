"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import Logo from "@/components/shared/Logo";
import Button from "@/components/ui/Button";

export default function VerifyPhonePage() {
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [countdown, setCountdown] = useState(300);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
    const timer = setInterval(() => {
      setCountdown((c) => (c > 0 ? c - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleChange = (index: number, value: string) => {
    if (value.length > 1) value = value[value.length - 1];
    if (!/^\d*$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    const newOtp = [...otp];
    for (let i = 0; i < pasted.length; i++) {
      newOtp[i] = pasted[i];
    }
    setOtp(newOtp);
    inputRefs.current[Math.min(pasted.length, 5)]?.focus();
  };

  const minutes = Math.floor(countdown / 60);
  const seconds = countdown % 60;

  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/3 left-1/3 w-80 h-80 bg-accent-blue/5 rounded-full blur-[120px]" />
      </div>

      <div className="relative w-full max-w-md text-center">
        <Logo className="justify-center" />

        <h1 className="mt-8 text-2xl font-bold font-[var(--font-display)]">Verify your phone</h1>
        <p className="mt-2 text-text-secondary text-sm">
          We&apos;ve sent a 6-digit OTP to <span className="text-text-primary font-medium">+91 98765 43210</span>
        </p>

        {/* OTP inputs */}
        <div className="mt-8 flex justify-center gap-3" onPaste={handlePaste}>
          {otp.map((digit, i) => (
            <input
              key={i}
              ref={(el) => { inputRefs.current[i] = el; }}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={(e) => handleChange(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              className={`
                w-12 h-14 text-center text-xl font-bold rounded-xl border
                bg-bg-surface transition-all duration-200
                focus:outline-none focus:ring-2 focus:ring-accent-blue/40 focus:border-accent-blue
                ${digit ? "border-accent-blue" : "border-border-default"}
              `}
            />
          ))}
        </div>

        {/* Countdown */}
        <div className="mt-6">
          {countdown > 0 ? (
            <p className="text-sm text-text-tertiary">
              Resend OTP in <span className="text-text-primary font-medium">{minutes}:{seconds.toString().padStart(2, "0")}</span>
            </p>
          ) : (
            <button className="text-sm text-accent-coral hover:underline font-medium">Resend OTP</button>
          )}
        </div>

        <div className="mt-8">
          <Link href="/onboarding/location">
            <Button fullWidth size="lg" disabled={otp.some((d) => !d)}>
              Verify & Continue
            </Button>
          </Link>
        </div>

        <p className="mt-6 text-xs text-text-tertiary">
          Wrong number?{" "}
          <Link href="/auth/register" className="text-accent-blue hover:underline">Change</Link>
        </p>
      </div>
    </main>
  );
}
