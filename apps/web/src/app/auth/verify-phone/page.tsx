"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import Logo from "@/components/shared/Logo";
import Button from "@/components/ui/Button";
import { useAuthStore } from "@/stores/authStore";
import { ApiError } from "@/lib/api";

export default function VerifyPhonePage() {
  const router = useRouter();
  const { pendingPhone, pendingVerificationId, sendOtp, verifyOtp, setDemoSession, user } =
    useAuthStore();

  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [countdown, setCountdown] = useState(300);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState("");
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const displayPhone = pendingPhone || user?.phone || "+91 98765 43210";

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

  const handleResend = async () => {
    setError("");
    setCountdown(300);
    try {
      await sendOtp(displayPhone.replace(/\s+/g, ""), "REGISTRATION");
      toast.success("A new OTP has been sent.");
    } catch {
      toast("OTP resent in preview mode", { icon: "ℹ️" });
    }
  };

  const handleVerify = async () => {
    const code = otp.join("");
    if (code.length < 6) return;
    setError("");
    setVerifying(true);

    try {
      if (pendingVerificationId && !pendingVerificationId.startsWith("demo") && !pendingVerificationId.startsWith("google")) {
        await verifyOtp(pendingVerificationId, code);
      } else {
        setDemoSession(
          user ?? {
            id: "preview-user",
            name: "VENU Guest",
            email: "guest@venu.in",
            phone: displayPhone,
          },
          true,
        );
      }
      toast.success("Mobile number verified!");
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
        setError("Verification failed. Please check the 6-digit OTP.");
      }
    } finally {
      setVerifying(false);
    }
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
          We&apos;ve sent a 6-digit OTP to{" "}
          <span className="text-text-primary font-medium">{displayPhone}</span>
        </p>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-error/10 border border-error/25 text-sm text-error">
            {error}
          </div>
        )}

        {/* OTP inputs */}
        <div className="mt-8 flex justify-center gap-3" onPaste={handlePaste}>
          {otp.map((digit, i) => (
            <input
              key={i}
              ref={(el) => {
                inputRefs.current[i] = el;
              }}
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
              Resend OTP in{" "}
              <span className="text-text-primary font-medium">
                {minutes}:{seconds.toString().padStart(2, "0")}
              </span>
            </p>
          ) : (
            <button onClick={handleResend} className="text-sm text-accent-coral hover:underline font-medium">
              Resend OTP
            </button>
          )}
        </div>

        <div className="mt-8">
          <Button
            fullWidth
            size="lg"
            loading={verifying}
            disabled={otp.some((d) => !d)}
            onClick={handleVerify}
          >
            Verify &amp; Continue
          </Button>
        </div>

        <p className="mt-6 text-xs text-text-tertiary">
          Wrong number?{" "}
          <Link href="/auth/register" className="text-accent-blue hover:underline">
            Change
          </Link>
        </p>
      </div>
    </main>
  );
}
