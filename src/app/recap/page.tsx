"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { Avatar } from "@/components/avatars";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  ClockIcon,
  HeartIcon,
  MessageIcon,
  PhoneIcon,
  RefreshIcon,
  SoundWave,
  SparkleIcon,
  StarIcon,
} from "@/components/icons";
import { Logo } from "@/components/logo";
import {
  CALL_QUESTIONS,
  DEMO_MATCH,
  buildDefaultRecap,
  fetchMe,
  firstName,
  formatDuration,
  getSharedReasons,
  loadRecap,
  resolveAnswers,
  type CallAnswers,
  type MeResponse,
  type Recap,
} from "@/lib/demo";
import { useHydrated } from "@/lib/use-hydrated";

type DateIdea = {
  title: string;
  steps: string;
  tag: string;
  tint: "blush" | "butter" | "mint" | "lavender";
};

const QUESTION_LABELS: Record<string, string> = {
  evening: "Your perfect low-key evening",
  compliment: "The compliment that lands",
  lookingFor: "What you’re hoping to find",
  loveLanguage: "Your love language",
  firstDate: "Your ideal first date",
};

const DATE_IDEAS: Record<string, DateIdea> = {
  "Coffee that turns into a walk": {
    tag: "Low-key, zero pressure",
    title: "Coffee, then keep walking",
    steps:
      "Pick a café near a park or a nice block. Order something sweet, then let the walk decide how long the date lasts.",
    tint: "mint",
  },
  "A record shop and snacks": {
    tag: "Playful and easy to talk over",
    title: "One record each, then snacks",
    steps:
      "Meet at a record shop and pick one album for the other person. Defend your pick over fries or dumplings after.",
    tint: "butter",
  },
  "One drink, low stakes": {
    tag: "Short and sweet",
    title: "One drink, corner booth",
    steps:
      "Find a cozy bar with a corner booth and a short menu. One drink, no pressure to turn it into a whole night.",
    tint: "blush",
  },
  "Something a little adventurous": {
    tag: "A little brave together",
    title: "Try something neither of you is good at",
    steps:
      "Book a beginner ceramics class, a climbing session, or a tasting. Being slightly bad at something together breaks the ice fast.",
    tint: "lavender",
  },
};

const FALLBACK_IDEA: DateIdea = {
  tag: "Mira’s suggestion",
  title: "Keep it simple and talkable",
  steps:
    "Pick a place with good snacks and room to linger. The best first dates leave space for one more question.",
  tint: "butter",
};

const TINT_CLASSES: Record<DateIdea["tint"], string> = {
  blush: "bg-blush-soft text-berry",
  butter: "bg-butter text-ink",
  mint: "bg-mint text-teal-deep",
  lavender: "bg-lavender-soft text-lavender-deep",
};

function buildIdeaList(answers: Required<CallAnswers>): DateIdea[] {
  const primary = DATE_IDEAS[answers.firstDate] ?? FALLBACK_IDEA;
  const others = Object.values(DATE_IDEAS).filter((idea) => idea.title !== primary.title);
  return [primary, ...others];
}

function buildCopyText(recap: Recap, answers: Required<CallAnswers>): string {
  const name = firstName(recap.profile.name);
  const lines = [
    "Dash! date recap (demo)",
    `${name} + Maya`,
    `Time on the call: ${formatDuration(recap.durationSeconds)}`,
    "",
    "Why Mira thought you clicked:",
    ...getSharedReasons(answers).map((reason) => `- ${reason.label}: ${reason.text}`),
    "",
    "What Mira heard:",
    ...CALL_QUESTIONS.map((question) => `- ${QUESTION_LABELS[question.id]}: ${answers[question.id]}`),
    "",
    "Maya’s opener:",
    `“${DEMO_MATCH.opener}”`,
    "",
    "Simulated demo recap — everyone and everything here is made up for the UI prototype.",
  ];
  return lines.join("\n");
}

export default function RecapPage() {
  const hydrated = useHydrated();
  if (!hydrated) return <RecapLoading />;
  return <RecapExperience />;
}

function RecapLoading() {
  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden bg-cream px-5">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -right-24 -top-28 h-[26rem] w-[26rem] rounded-full bg-butter/70" />
        <div className="absolute -left-28 bottom-[-8rem] h-[24rem] w-[24rem] rounded-full bg-lavender-soft/80" />
      </div>
      <div role="status" className="relative z-10 flex flex-col items-center gap-3 text-center">
        <Avatar kind="mira" size={84} className="ring-4 ring-paper shadow-candy" />
        <p className="font-display text-xl font-extrabold text-ink">Pulling up your recap…</p>
      </div>
    </main>
  );
}

function RecapExperience() {
  const [recap] = useState<Recap>(() => loadRecap() ?? buildDefaultRecap());
  const [liveMe, setLiveMe] = useState<MeResponse | null>(null);
  const [syncingLive, setSyncingLive] = useState(false);
  const [ideaIndex, setIdeaIndex] = useState(0);
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "error">("idle");
  const timeoutRef = useRef<number | null>(null);

  const refreshLiveProfile = useCallback(async () => {
    setSyncingLive(true);
    try {
      const me = await fetchMe();
      if (me.authenticated) {
        setLiveMe(me);
      }
      return me;
    } finally {
      setSyncingLive(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    let retryId: number | null = null;
    const isLiveRedirect = new URLSearchParams(window.location.search).get("live") === "1";

    fetchMe()
      .then((me) => {
        if (cancelled || !me.authenticated) return;
        setLiveMe(me);
        const hasAnswers =
          (me.profile?.hinge_answers?.length ?? 0) > 0 || (me.profile?.rating_answers?.length ?? 0) > 0;
        if (isLiveRedirect && !hasAnswers) {
          // Bolna's save_profile tool can finish a moment after local hangup; poll once shortly after.
          retryId = window.setTimeout(() => {
            if (!cancelled) void refreshLiveProfile();
          }, 1800);
        }
      })
      .catch(() => {
        // Stay gracefully on session recap if unauthenticated or offline.
      });

    return () => {
      cancelled = true;
      if (retryId !== null) window.clearTimeout(retryId);
      if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
    };
  }, [refreshLiveProfile]);

  const answers = useMemo(() => resolveAnswers(recap.answers), [recap]);
  const sharedReasons = useMemo(() => getSharedReasons(answers), [answers]);
  const ideas = useMemo(() => buildIdeaList(answers), [answers]);

  const liveProfile = liveMe?.authenticated ? liveMe.profile : null;
  const liveHinge = Array.isArray(liveProfile?.hinge_answers) ? liveProfile.hinge_answers : [];
  const liveRatings = Array.isArray(liveProfile?.rating_answers) ? liveProfile.rating_answers : [];
  const hasLiveCallData = liveHinge.length > 0 || liveRatings.length > 0 || Boolean(liveProfile?.summary);

  const displayFullName = liveProfile?.name?.trim() || recap.profile.name.trim() || "You";
  const name = firstName(displayFullName);
  const fullName = displayFullName;
  const idea = ideas[Math.min(ideaIndex, ideas.length - 1)];
  const sharedReasonIcons = [HeartIcon, StarIcon, SparkleIcon];

  async function copyRecap() {
    const text = buildCopyText(recap, answers);
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied) {
      try {
        const area = document.createElement("textarea");
        area.value = text;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        copied = document.execCommand("copy");
        document.body.removeChild(area);
      } catch {
        copied = false;
      }
    }
    setCopyStatus(copied ? "copied" : "error");
    if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
    timeoutRef.current = window.setTimeout(() => setCopyStatus("idle"), 2800);
  }

  return (
    <main className="relative min-h-dvh overflow-hidden bg-cream pb-16">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -right-28 top-[6%] h-[26rem] w-[26rem] rounded-full bg-butter/60" />
        <div className="absolute -left-32 top-[46%] h-[24rem] w-[24rem] rounded-full bg-lavender-soft/70" />
        <div className="absolute bottom-[-10rem] right-[14%] h-[24rem] w-[24rem] rounded-full bg-blush-soft/70" />
      </div>

      <header className="relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-5 py-5 sm:px-8 sm:py-6">
        <Logo />
        <nav aria-label="Recap actions" className="flex items-center gap-2 sm:gap-3">
          {liveMe?.authenticated && (
            <Link href="/profile" className="btn btn-ink btn-sm">
              My profile
            </Link>
          )}
          <Link href="/" className="btn btn-line btn-sm">
            <ArrowLeftIcon size={16} />
            Home
          </Link>
        </nav>
      </header>

      <div className="relative z-10 mx-auto w-full max-w-6xl px-5 pt-1 sm:px-8">
        {/* ============ Hero recap card ============ */}
        <section className="on-dark relative overflow-hidden rounded-[2.5rem] bg-teal-deep px-6 py-8 text-cream shadow-lift sm:rounded-[3rem] sm:px-10 sm:py-12 lg:px-14">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="absolute -right-24 -top-28 h-[26rem] w-[26rem] rounded-full bg-teal/45" />
            <div className="absolute -bottom-32 left-[16%] h-[22rem] w-[22rem] rounded-full bg-teal-mid/60" />
            <div className="confetti-field-light absolute left-[6%] top-[10%] hidden h-24 w-24 rounded-2xl opacity-50 lg:block" />
            <SparkleIcon size={30} className="animate-floaty absolute left-[48%] top-[12%] hidden text-butter/80 lg:block" />
          </div>

          <div className="relative z-10 grid items-center gap-10 lg:grid-cols-[1.08fr_0.92fr] lg:gap-10">
            <div className="animate-rise">
              <div className="flex flex-wrap items-center gap-2">
                <span className="pill pill-ghost-light">
                  <span className="h-2 w-2 rounded-full bg-mint" />
                  Call wrapped
                </span>
                <span className="pill pill-ghost-light tabular-nums">
                  <ClockIcon size={13} />
                  {formatDuration(recap.durationSeconds)} on the call
                </span>
              </div>

              <h1 className="mt-5 font-display text-[clamp(2.9rem,6.4vw,5.2rem)] font-black leading-[0.88] tracking-[-0.04em] text-cream">
                {name} + {DEMO_MATCH.name}.
                <span className="mt-2 block text-butter">That was a good call.</span>
              </h1>

              <p className="mt-6 max-w-[46ch] text-lg font-semibold leading-relaxed text-cream/85">
                Mira stayed on the line the whole time and heard plenty. Here’s the short version of your call — and one
                easy next move.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button type="button" onClick={copyRecap} className="btn btn-cream btn-lg">
                  {copyStatus === "copied" ? <CheckIcon size={19} /> : <MessageIcon size={19} />}
                  {copyStatus === "copied" ? "Recap copied" : "Copy your recap"}
                </button>
                {liveMe?.authenticated && (
                  <Link href="/profile" className="btn btn-line-light btn-lg">
                    View your profile
                    <ArrowRightIcon size={18} />
                  </Link>
                )}
                <Link href="/call" className="btn btn-line-light btn-lg">
                  <PhoneIcon size={18} />
                  Ring Mira again
                </Link>
              </div>

              <p role="status" aria-live="polite" className="mt-3 min-h-5 text-sm font-semibold text-butter">
                {copyStatus === "copied"
                  ? "Copied to your clipboard — paste it wherever you keep notes."
                  : copyStatus === "error"
                    ? "Couldn’t reach the clipboard. Your highlights are all right below."
                    : ""}
              </p>
            </div>

            {/* Keepsake collage */}
            <div aria-hidden="true" className="relative mx-auto hidden h-[21rem] w-full max-w-[25rem] sm:block">
              <div
                className="animate-floaty absolute left-0 top-[4%] w-[58%] -rotate-[3deg] rounded-[2rem] bg-paper p-4 text-ink shadow-lift"
                style={{ "--tilt": "-3deg", animationDuration: "7.4s" } as CSSProperties}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="pill bg-mint px-2.5 py-1 text-[10px]">
                    <span className="h-2 w-2 rounded-full bg-success" />
                    Met on the call
                  </span>
                  <HeartIcon size={14} className="text-berry" />
                </div>
                <div className="mt-4 flex items-center justify-center">
                  <Avatar kind="maya" size={92} className="ring-4 ring-blush-soft" />
                </div>
                <p className="mt-3 text-center font-display text-[1.35rem] font-black leading-none tracking-[-0.02em]">
                  {DEMO_MATCH.name}, {DEMO_MATCH.age}
                </p>
                <p className="mt-1 text-center text-[11px] font-bold text-ink/55">{DEMO_MATCH.pronouns}</p>
                <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                  {DEMO_MATCH.tags.slice(0, 2).map((tag, index) => (
                    <span
                      key={tag}
                      className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                        index === 0 ? "bg-blush-soft text-ink" : "bg-butter text-ink"
                      }`}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <div
                className="animate-floaty absolute bottom-[1%] right-0 w-[52%] rotate-[4deg] rounded-[2rem] bg-berry p-4 text-cream shadow-lift"
                style={{ "--tilt": "4deg", animationDuration: "8.2s", animationDelay: "0.5s" } as CSSProperties}
              >
                <div className="flex items-center gap-2.5">
                  <Avatar kind="you" size={46} className="ring-[3px] ring-cream/25" />
                  <div className="min-w-0">
                    <p className="font-display text-[1.05rem] font-extrabold leading-none">{fullName}</p>
                    <p className="mt-1 text-[11px] font-semibold text-cream/70">On the line tonight</p>
                  </div>
                </div>
                <div className="mt-3.5 rounded-[1.25rem] bg-cream/12 px-3 py-2.5">
                  <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-cream/60">Mira’s note</p>
                  <p className="mt-1 font-display text-[0.95rem] font-bold leading-snug">
                    “I had a feeling about you two.”
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2 text-[10px] font-bold text-cream/75">
                  <span className="inline-flex items-center gap-1.5">
                    <SparkleIcon size={11} className="text-butter" />
                    Hosted by Mira
                  </span>
                  <SoundWave bars={4} className="text-butter" />
                </div>
              </div>

              <span className="absolute left-[46%] top-[2%] z-20 grid h-11 w-11 rotate-12 place-items-center rounded-2xl bg-butter text-ink shadow-candy">
                <StarIcon size={18} />
              </span>
              <span className="absolute bottom-[42%] left-[-2%] z-20 grid h-10 w-10 -rotate-12 place-items-center rounded-full bg-blush text-berry shadow-candy">
                <HeartIcon size={16} />
              </span>
            </div>
          </div>
        </section>

        {/* ============ Why you clicked ============ */}
        <section aria-labelledby="clicked-title" className="mt-6">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
            <h2
              id="clicked-title"
              className="font-display text-[clamp(1.9rem,3.8vw,2.8rem)] font-black leading-[0.98] tracking-[-0.03em] text-ink"
            >
              Why she thought you’d click.
            </h2>
            <p className="text-sm font-semibold text-ink/55">Based on the answers you tapped during the call.</p>
          </div>

          <ul className="mt-5 grid gap-4 md:grid-cols-3">
            {sharedReasons.map((reason, index) => {
              const Icon = sharedReasonIcons[index % sharedReasonIcons.length];
              const tints = ["bg-blush-soft", "bg-butter", "bg-lavender-soft"];
              return (
                <li
                  key={reason.label}
                  className={`animate-rise relative overflow-hidden rounded-[2rem] p-5 shadow-soft sm:p-6 ${tints[index % 3]}`}
                  style={{ animationDelay: `${index * 70}ms` }}
                >
                  <span className="grid h-11 w-11 -rotate-6 place-items-center rounded-[1rem] bg-paper text-berry shadow-soft">
                    <Icon size={19} />
                  </span>
                  <h3 className="mt-5 font-display text-[1.3rem] font-extrabold leading-[1.05] tracking-[-0.02em] text-ink">
                    {reason.label}
                  </h3>
                  <p className="mt-2.5 text-[0.97rem] font-semibold leading-relaxed text-ink/75">{reason.text}</p>
                </li>
              );
            })}
          </ul>
        </section>

        {/* ============ Two-column details ============ */}
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.04fr_0.96fr]">
          {/* What Mira heard */}
          <section aria-labelledby="heard-title" className="rounded-[2.25rem] bg-paper p-5 shadow-candy sm:rounded-[2.5rem] sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2
                id="heard-title"
                className="font-display text-[clamp(1.8rem,3.2vw,2.3rem)] font-black leading-none tracking-[-0.03em] text-ink"
              >
                What Mira heard.
              </h2>
              <div className="flex items-center gap-2">
                {liveMe?.authenticated && (
                  <button
                    type="button"
                    onClick={() => void refreshLiveProfile()}
                    disabled={syncingLive}
                    className="btn btn-line btn-sm"
                  >
                    <RefreshIcon size={14} className={syncingLive ? "animate-spin" : ""} />
                    {syncingLive ? "Syncing…" : "Refresh"}
                  </button>
                )}
                <span className="pill bg-cream">
                  <SparkleIcon size={12} className="text-berry" />
                  {hasLiveCallData
                    ? `${liveHinge.length + liveRatings.length} saved`
                    : `${CALL_QUESTIONS.length} of ${CALL_QUESTIONS.length} answered`}
                </span>
              </div>
            </div>

            {hasLiveCallData ? (
              <div className="mt-6 space-y-5">
                {liveProfile?.summary && (
                  <p className="rounded-[1.4rem] bg-butter-soft p-4 font-display text-[1.05rem] font-bold leading-snug text-ink">
                    “{liveProfile.summary}”
                  </p>
                )}
                {liveHinge.length > 0 && (
                  <dl className="divide-y-2 divide-dashed divide-ink/10">
                    {liveHinge.map((item, index) => (
                      <div key={`${item.question}-${index}`} className="py-3.5 first:pt-0 last:pb-0">
                        <dt className="text-xs font-extrabold uppercase tracking-[0.08em] text-ink/55">
                          {item.question}
                        </dt>
                        <dd className="mt-1.5 font-display text-[1.05rem] font-extrabold text-ink">
                          “{item.answer}”
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
                {liveRatings.length > 0 && (
                  <div className="space-y-2.5 pt-2">
                    {liveRatings.map((item, index) => (
                      <div
                        key={`${item.prompt}-${index}`}
                        className="flex items-center justify-between gap-3 rounded-[1.25rem] bg-cream px-4 py-3"
                      >
                        <span className="text-sm font-bold text-ink">{item.prompt}</span>
                        <span className="shrink-0 rounded-full bg-ink px-2.5 py-1 font-display text-xs font-extrabold tabular-nums text-cream">
                          {item.score} / 5
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <dl className="mt-6 divide-y-2 divide-dashed divide-ink/10">
                {CALL_QUESTIONS.map((question, index) => (
                  <div key={question.id} className="grid gap-1.5 py-4 first:pt-0 last:pb-0 sm:grid-cols-[1fr_auto] sm:items-center sm:gap-5">
                    <dt className="flex items-start gap-3">
                      <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-cream font-display text-[11px] font-black text-ink/60">
                        {index + 1}
                      </span>
                      <span className="font-display text-[1rem] font-extrabold leading-snug tracking-[-0.01em] text-ink">
                        {QUESTION_LABELS[question.id]}
                      </span>
                    </dt>
                    <dd className="pl-9 sm:pl-0">
                      <span className="inline-flex rounded-full bg-cream px-3.5 py-2 text-[0.9rem] font-bold leading-tight text-ink/80">
                        {answers[question.id]}
                      </span>
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </section>

          <div className="flex flex-col gap-6">
            {/* Maya's opener */}
            <section
              aria-labelledby="opener-title"
              className="relative overflow-hidden rounded-[2.25rem] bg-butter p-5 text-ink shadow-soft sm:rounded-[2.5rem] sm:p-7"
            >
              <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-butter-soft/80" />
              <div className="relative z-10 flex items-start gap-4">
                <Avatar kind="maya" size={60} className="shrink-0 ring-4 ring-paper shadow-soft" />
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink/55">Maya’s opener</p>
                  <h2
                    id="opener-title"
                    className="mt-1 font-display text-[1.3rem] font-extrabold leading-none tracking-[-0.02em]"
                  >
                    {DEMO_MATCH.name}, {DEMO_MATCH.age}
                  </h2>
                </div>
              </div>
              <p className="relative z-10 mt-5 font-display text-[clamp(1.35rem,2.4vw,1.7rem)] font-black leading-[1.15] tracking-[-0.02em] text-ink">
                “{DEMO_MATCH.opener}”
              </p>
              <p className="relative z-10 mt-4 flex items-start gap-2 text-sm font-semibold leading-relaxed text-ink/65">
                <MessageIcon size={16} className="mt-0.5 shrink-0" />
                Borrow it as your first message, or bring it up on the next call. No pressure either way.
              </p>
            </section>

            {/* Date idea */}
            <section
              aria-labelledby="idea-title"
              className="relative flex flex-1 flex-col overflow-hidden rounded-[2.25rem] bg-teal-deep p-5 text-cream shadow-deep sm:rounded-[2.5rem] sm:p-7"
            >
              <div className="on-dark">
                <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                  <div className="absolute -bottom-20 -right-16 h-52 w-52 rounded-full bg-teal/45" />
                  <SparkleIcon size={24} className="absolute right-7 top-7 text-butter/70" />
                </div>

                <div className="relative z-10">
                  <span
                    key={idea.title}
                    className={`animate-pop pill px-2.5 py-1 text-[10px] ${TINT_CLASSES[idea.tint]}`}
                  >
                    {idea.tag}
                  </span>

                  <h2
                    id="idea-title"
                    key={idea.title}
                    className="animate-rise mt-4 font-display text-[clamp(1.8rem,3.4vw,2.35rem)] font-black leading-[1.02] tracking-[-0.03em] text-cream"
                  >
                    {idea.title}
                  </h2>
                  <p key={idea.steps} className="animate-rise mt-3 max-w-[44ch] text-[1rem] font-semibold leading-relaxed text-cream/80">
                    {idea.steps}
                  </p>

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setIdeaIndex((current) => (current + 1) % ideas.length)}
                      className="btn btn-cream"
                    >
                      <RefreshIcon size={17} />
                      Another idea
                    </button>
                    <span className="text-xs font-bold tabular-nums text-cream/55">
                      {Math.min(ideaIndex, ideas.length - 1) + 1} / {ideas.length} ideas
                    </span>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* ============ Closing actions ============ */}
        <section className="mt-6 flex flex-col items-start justify-between gap-5 rounded-[2.25rem] border-2 border-dashed border-ink/15 bg-paper/70 px-6 py-6 sm:flex-row sm:items-center sm:rounded-[2.5rem] sm:px-8">
          <div>
            <h2 className="font-display text-[1.5rem] font-extrabold leading-tight tracking-[-0.02em] text-ink">
              Want a different kind of night?
            </h2>
            <p className="mt-1.5 max-w-[52ch] text-sm font-semibold leading-relaxed text-ink/65">
              Another call means another set of answers and another simulated introduction. No account needed in this
              prototype.
            </p>
          </div>
          <div className="flex w-full flex-wrap gap-3 sm:w-auto">
            <Link href="/signup" className="btn btn-ink w-full sm:w-auto">
              Start a new call
              <ArrowRightIcon size={18} />
            </Link>
            <Link href="/" className="btn btn-line w-full sm:w-auto">
              Back home
            </Link>
          </div>
        </section>

        <p className="mt-6 text-center text-xs font-semibold leading-relaxed text-ink/55">
          Demo recap · {fullName}, Maya, Mira, and every answer are simulated for this UI prototype. Nothing here is a
          real profile, match, or claim.
        </p>
      </div>
    </main>
  );
}
