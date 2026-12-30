"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Avatar } from "@/components/avatars";
import { ArrowRightIcon, HeartIcon, PhoneIcon, RefreshIcon, ShieldHeartIcon, SparkleIcon } from "@/components/icons";
import { Logo } from "@/components/logo";
import { saveProfile } from "@/lib/demo";

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginFallback />}>
      <LoginContent />
    </Suspense>
  );
}

function LoginFallback() {
  return (
    <main className="grid min-h-dvh place-items-center bg-cream px-5">
      <Logo />
    </main>
  );
}

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/profile";

  const [phoneNumber, setPhoneNumber] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const digits = phoneNumber.replace(/\D/g, "");
    if (digits.length < 7 || digits.length > 15) {
      setError("Enter the phone number linked to your Dash! profile.");
      return;
    }
    if (!/^\d{4}$/.test(pin)) {
      setError("Enter your 4-digit passcode.");
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone_number: digits, pin }),
      });

      const data = (await response.json()) as {
        error?: string;
        user_id?: string;
        phone_number?: number | null;
        profile?: {
          name?: string;
          age?: string | number;
          identity?: string;
          seeking?: string;
          interests?: string[];
          intent?: string;
        };
      };

      if (!response.ok) {
        setError(data.error ?? "Couldn’t log you in right now.");
        setSubmitting(false);
        return;
      }

      if (data.profile) {
        saveProfile({
          user_id: data.user_id,
          phone_number: data.phone_number ? String(data.phone_number) : digits,
          name: data.profile.name ?? "",
          age: data.profile.age !== undefined ? String(data.profile.age) : "",
          identity: data.profile.identity ?? "",
          seeking: data.profile.seeking ?? "",
          interests: Array.isArray(data.profile.interests) ? data.profile.interests : [],
          intent: data.profile.intent ?? "",
        });
      }

      router.push(nextPath.startsWith("/") ? nextPath : "/profile");
    } catch {
      setError("Network error while logging in. Try again.");
      setSubmitting(false);
    }
  }

  return (
    <div className="relative min-h-dvh overflow-hidden bg-cream">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -right-24 -top-28 h-[28rem] w-[28rem] rounded-full bg-butter/70" />
        <div className="absolute -left-32 top-[40%] h-[24rem] w-[24rem] rounded-full bg-lavender-soft/80" />
        <div className="absolute bottom-[-10rem] right-[14%] h-[22rem] w-[22rem] rounded-full bg-blush-soft/70" />
        <SparkleIcon size={32} className="absolute left-[46%] top-24 hidden text-berry/45 lg:block" />
      </div>

      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-5 sm:px-8 sm:py-6">
        <Logo />
        <Link href="/signup" className="btn btn-line btn-sm">
          New here? Sign up
        </Link>
      </header>

      <main className="relative z-10 mx-auto grid w-full max-w-6xl gap-6 px-5 pb-16 pt-2 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-10">
        <section className="rounded-[2.25rem] bg-paper p-6 shadow-candy sm:rounded-[2.75rem] sm:p-9">
          <span className="pill bg-blush-soft text-ink">
            <HeartIcon size={12} className="text-berry" />
            Welcome back
          </span>

          <h1 className="mt-4 font-display text-[clamp(2.15rem,4.4vw,3rem)] font-black leading-[0.98] tracking-[-0.03em] text-ink">
            Log in to Dash!
          </h1>
          <p className="mt-3 max-w-[44ch] text-[1.02rem] font-semibold leading-relaxed text-ink/70">
            View all the profile answers Mira saved from your call, or jump back on the line to update them.
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5">
            <div>
              <label htmlFor="login-phone" className="field-label">
                Phone number
              </label>
              <input
                id="login-phone"
                name="phone_number"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="e.g. 9876543210"
                value={phoneNumber}
                onChange={(event) => {
                  setPhoneNumber(event.target.value);
                  setError(null);
                }}
                className="field-input tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="login-pin" className="field-label">
                4-digit passcode
              </label>
              <input
                id="login-pin"
                name="pin"
                type="password"
                inputMode="numeric"
                maxLength={4}
                autoComplete="current-password"
                placeholder="••••"
                value={pin}
                onChange={(event) => {
                  setPin(event.target.value.replace(/\D/g, ""));
                  setError(null);
                }}
                className="field-input tabular-nums tracking-[0.25em]"
              />
              <p className="mt-2 text-xs font-semibold leading-relaxed text-ink/60">
                First time logging in after a phone/voice call? Enter the phone number you gave Mira and pick a 4-digit
                passcode to claim your profile.
              </p>
            </div>

            {error && (
              <p role="alert" className="field-error">
                {error}
              </p>
            )}

            <div className="pt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="submit"
                disabled={submitting}
                aria-busy={submitting}
                className="btn btn-ink btn-lg w-full sm:w-auto sm:min-w-[12rem]"
              >
                {submitting ? "Checking…" : "Log in"}
                {submitting ? <RefreshIcon size={18} className="animate-spin" /> : <ArrowRightIcon size={18} />}
              </button>
              <Link href="/signup" className="text-link text-sm">
                Create a new profile instead
              </Link>
            </div>
          </form>
        </section>

        <aside className="on-dark relative overflow-hidden rounded-[2.25rem] bg-teal-deep p-6 text-cream shadow-lift sm:rounded-[2.75rem] sm:p-8">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-teal/50" />
            <div className="absolute -bottom-24 -left-16 h-52 w-52 rounded-full bg-teal-mid/60" />
          </div>
          <div className="relative z-10">
            <div className="flex items-center gap-3.5">
              <Avatar kind="mira" size={68} className="ring-4 ring-cream/15" />
              <div>
                <p className="font-display text-2xl font-black leading-none text-cream">Mira</p>
                <p className="mt-1 text-sm font-semibold text-cream/70">Your Dash! wingwoman</p>
              </div>
            </div>
            <p className="mt-6 rounded-[1.5rem] bg-cream/10 p-4 font-display text-[1.1rem] font-bold leading-snug text-cream">
              “Log in once and I’ll keep your basics, Hinge answers, and vibe ratings right here after every call.”
            </p>
            <div className="mt-6 flex items-start gap-2.5 text-xs font-semibold leading-relaxed text-cream/75">
              <ShieldHeartIcon size={17} className="mt-0.5 shrink-0 text-mint" />
              Your phone number links your browser sign-up to your voice call so nothing gets lost.
            </div>
            <div className="mt-6">
              <Link href="/signup" className="btn btn-cream w-full sm:w-auto">
                <PhoneIcon size={17} />
                New here? Start with a call
              </Link>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}
