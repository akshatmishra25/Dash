"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Avatar } from "@/components/avatars";
import {
  ArrowRightIcon,
  HeartIcon,
  MessageIcon,
  PhoneIcon,
  RefreshIcon,
  SparkleIcon,
  StarIcon,
} from "@/components/icons";
import { Logo } from "@/components/logo";
import { fetchMe, type MeResponse } from "@/lib/demo";

export default function ProfilePage() {
  const router = useRouter();
  const [me, setMe] = useState<MeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadProfileData = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      try {
        const result = await fetchMe();
        if (!result.authenticated) {
          router.replace("/login?next=/profile");
          return;
        }
        setMe(result);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [router],
  );

  useEffect(() => {
    const controller = new AbortController();
    fetchMe(controller.signal)
      .then((result) => {
        if (!result.authenticated) {
          router.replace("/login?next=/profile");
          return;
        }
        setMe(result);
        setLoading(false);
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setLoading(false);
      });
    return () => controller.abort();
  }, [router]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
  }

  if (loading || !me?.profile) {
    return (
      <main className="grid min-h-dvh place-items-center bg-cream px-5">
        <div role="status" className="flex flex-col items-center gap-3 text-center">
          <Avatar kind="mira" size={80} className="ring-4 ring-paper shadow-candy" />
          <p className="font-display text-xl font-extrabold text-ink">Loading your Dash! profile…</p>
        </div>
      </main>
    );
  }

  const profile = me.profile;
  const hingeAnswers = Array.isArray(profile.hinge_answers) ? profile.hinge_answers : [];
  const ratingAnswers = Array.isArray(profile.rating_answers) ? profile.rating_answers : [];
  const interests = Array.isArray(profile.interests) ? profile.interests : [];
  const hasCallAnswers = hingeAnswers.length > 0 || ratingAnswers.length > 0 || Boolean(profile.summary);

  return (
    <main className="relative min-h-dvh overflow-hidden bg-cream pb-16">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -right-28 top-[6%] h-[26rem] w-[26rem] rounded-full bg-butter/60" />
        <div className="absolute -left-32 top-[46%] h-[24rem] w-[24rem] rounded-full bg-lavender-soft/70" />
        <div className="absolute bottom-[-10rem] right-[14%] h-[24rem] w-[24rem] rounded-full bg-blush-soft/70" />
      </div>

      <header className="relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-5 py-5 sm:px-8 sm:py-6">
        <Logo />
        <nav aria-label="Profile navigation" className="flex flex-wrap items-center gap-2 sm:gap-3">
          <Link href="/recap" className="btn btn-line btn-sm">
            Date recap
          </Link>
          <button type="button" onClick={handleLogout} className="btn btn-line btn-sm">
            Log out
          </button>
        </nav>
      </header>

      <div className="relative z-10 mx-auto w-full max-w-6xl space-y-6 px-5 pt-1 sm:px-8">
        {/* Hero profile summary */}
        <section className="on-dark relative overflow-hidden rounded-[2.5rem] bg-teal-deep px-6 py-8 text-cream shadow-lift sm:rounded-[3rem] sm:px-10 sm:py-11">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="absolute -right-24 -top-28 h-[26rem] w-[26rem] rounded-full bg-teal/45" />
            <div className="absolute -bottom-32 left-[16%] h-[22rem] w-[22rem] rounded-full bg-teal-mid/60" />
          </div>

          <div className="relative z-10 grid items-center gap-8 lg:grid-cols-[1.15fr_0.85fr]">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="pill pill-ghost-light">
                  <span className="h-2 w-2 rounded-full bg-mint" />
                  Signed in
                </span>
                {me.phone_number && (
                  <span className="pill pill-ghost-light tabular-nums">
                    <PhoneIcon size={12} />
                    {me.phone_number}
                  </span>
                )}
              </div>

              <h1 className="mt-5 font-display text-[clamp(2.4rem,5.4vw,4.3rem)] font-black leading-[0.92] tracking-[-0.04em] text-cream">
                {profile.name || "Your profile"}
                {profile.age ? <span className="text-butter">, {profile.age}</span> : null}
              </h1>

              <p className="mt-4 max-w-[50ch] text-lg font-semibold leading-relaxed text-cream/85">
                {profile.summary
                  ? `“${profile.summary}”`
                  : "Everything you share with Mira during your call lands right here automatically."}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link href="/call" className="btn btn-cream btn-lg">
                  <PhoneIcon size={18} />
                  {hasCallAnswers ? "Call Mira to update" : "Start your call with Mira"}
                </Link>
                <button
                  type="button"
                  onClick={() => void loadProfileData(true)}
                  disabled={refreshing}
                  className="btn btn-line-light btn-lg"
                >
                  <RefreshIcon size={17} className={refreshing ? "animate-spin" : ""} />
                  {refreshing ? "Refreshing…" : "Refresh answers"}
                </button>
              </div>
            </div>

            <div className="rounded-[2rem] bg-paper p-5 text-ink shadow-candy sm:p-6">
              <div className="flex items-center gap-3">
                <Avatar kind="you" size={56} className="ring-4 ring-blush-soft" />
                <div>
                  <p className="font-display text-lg font-extrabold leading-none text-ink">The basics</p>
                  <p className="mt-1 text-xs font-bold text-ink/60">
                    {[profile.city, profile.identity, profile.seeking ? `Seeking ${profile.seeking}` : null]
                      .filter(Boolean)
                      .join(" · ") || "Filled from sign-up & call"}
                  </p>
                </div>
              </div>

              {profile.intent && (
                <div className="mt-4">
                  <span className="pill bg-butter text-ink">
                    <HeartIcon size={11} className="text-berry" />
                    {profile.intent}
                  </span>
                </div>
              )}

              {interests.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {interests.map((tag, index) => (
                    <span
                      key={tag}
                      className={`rounded-full px-3 py-1.5 text-xs font-bold text-ink ${
                        ["bg-blush-soft", "bg-mint", "bg-lavender-soft"][index % 3]
                      }`}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {!hasCallAnswers ? (
          <section className="rounded-[2.25rem] bg-paper p-6 text-center shadow-candy sm:rounded-[2.5rem] sm:p-10">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-butter text-ink shadow-soft">
              <SparkleIcon size={20} />
            </span>
            <h2 className="mt-4 font-display text-[1.9rem] font-black leading-tight tracking-[-0.03em] text-ink">
              No call answers saved yet.
            </h2>
            <p className="mx-auto mt-2.5 max-w-[46ch] text-[0.98rem] font-semibold leading-relaxed text-ink/70">
              Hop on a quick 3-minute voice call with Mira. As soon as she saves your profile, your Hinge answers and
              vibe ratings will show up right here.
            </p>
            <div className="mt-6">
              <Link href="/call" className="btn btn-ink btn-lg">
                Answer Mira’s call
                <ArrowRightIcon size={18} />
              </Link>
            </div>
          </section>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
            {/* Hinge prompt answers */}
            <section aria-labelledby="hinge-heading" className="rounded-[2.25rem] bg-paper p-5 shadow-candy sm:rounded-[2.5rem] sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2
                  id="hinge-heading"
                  className="font-display text-[clamp(1.75rem,3vw,2.25rem)] font-black leading-none tracking-[-0.03em] text-ink"
                >
                  Your Hinge answers.
                </h2>
                <span className="pill bg-blush-soft text-ink">
                  <MessageIcon size={12} className="text-berry" />
                  {hingeAnswers.length} saved
                </span>
              </div>

              {hingeAnswers.length === 0 ? (
                <p className="mt-5 text-sm font-semibold text-ink/65">
                  No open prompt answers recorded yet — call Mira again to add a few.
                </p>
              ) : (
                <ul className="mt-5 space-y-3.5">
                  {hingeAnswers.map((item, index) => (
                    <li
                      key={`${item.question}-${index}`}
                      className={`rounded-[1.6rem] p-4 sm:p-5 ${
                        ["bg-cream", "bg-blush-soft/55", "bg-lavender-soft/65"][index % 3]
                      }`}
                    >
                      <p className="text-xs font-extrabold uppercase tracking-[0.08em] text-ink/60">{item.question}</p>
                      <p className="mt-2 font-display text-[1.2rem] font-extrabold leading-snug text-ink">
                        “{item.answer}”
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* 1-to-5 rating answers */}
            <section aria-labelledby="ratings-heading" className="rounded-[2.25rem] bg-butter p-5 text-ink shadow-soft sm:rounded-[2.5rem] sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2
                  id="ratings-heading"
                  className="font-display text-[clamp(1.75rem,3vw,2.25rem)] font-black leading-none tracking-[-0.03em] text-ink"
                >
                  Your vibe ratings.
                </h2>
                <span className="pill bg-paper text-ink">
                  <StarIcon size={12} className="text-berry" />
                  1 to 5
                </span>
              </div>

              {ratingAnswers.length === 0 ? (
                <p className="mt-5 text-sm font-semibold text-ink/70">
                  No rating answers saved yet.
                </p>
              ) : (
                <ul className="mt-5 space-y-3.5">
                  {ratingAnswers.map((item, index) => (
                    <li key={`${item.prompt}-${index}`} className="rounded-[1.5rem] bg-paper p-4 shadow-soft">
                      <div className="flex items-start justify-between gap-3">
                        <p className="font-display text-[1rem] font-extrabold leading-snug text-ink">{item.prompt}</p>
                        <span className="shrink-0 rounded-full bg-ink px-2.5 py-1 font-display text-xs font-extrabold tabular-nums text-cream">
                          {item.score} / 5
                        </span>
                      </div>
                      <div className="mt-3 flex items-center gap-1.5" aria-hidden="true">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <span
                            key={n}
                            className={`h-2.5 flex-1 rounded-full ${
                              n <= item.score ? "bg-berry" : "bg-ink/12"
                            }`}
                          />
                        ))}
                      </div>
                      {item.note && (
                        <p className="mt-2 text-xs font-semibold text-ink/65">{item.note}</p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
