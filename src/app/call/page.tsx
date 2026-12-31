"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Avatar } from "@/components/avatars";
import {
  ArrowRightIcon,
  CheckIcon,
  ClockIcon,
  HeartIcon,
  MicIcon,
  MicOffIcon,
  PhoneIcon,
  PhoneIncomingIcon,
  PhoneOffIcon,
  RefreshIcon,
  SoundWave,
  SparkleIcon,
  StarIcon,
  UsersIcon,
  VolumeIcon,
  VolumeOffIcon,
  WaveIcon,
} from "@/components/icons";
import { Logo } from "@/components/logo";
import {
  CALL_QUESTIONS,
  DEMO_MATCH,
  ICEBREAKERS,
  MIRA_REACTIONS,
  fetchMe,
  firstName,
  formatDuration,
  getSharedReasons,
  loadProfile,
  resolveAnswers,
  saveProfile,
  saveRecap,
  type CallAnswers,
  type Profile,
} from "@/lib/demo";
import { useBolnaCall, describeBolnaError } from "@/lib/use-bolna-call";
import { useHydrated } from "@/lib/use-hydrated";
import type { ActiveMatch } from "@/lib/profiles";

type Stage = "ringing" | "live" | "questions" | "matching" | "connected";

const MATCH_SEARCH_MS = 2600;

function buildBolnaUserData(profile: Profile): Record<string, unknown> {
  return {
    ...(profile.user_id ? { user_id: profile.user_id } : {}),
    ...(profile.phone_number ? { phone_number: profile.phone_number } : {}),
    name: firstName(profile.name),
    full_name: profile.name,
    age: profile.age,
    identity: profile.identity,
    seeking: profile.seeking,
    interests: profile.interests.join(", "),
    intent: profile.intent,
  };
}

function readPeekStage(): Stage | null {
  const peek = new URLSearchParams(window.location.search).get("peek");
  return peek === "questions" || peek === "matching" || peek === "connected" ? peek : null;
}

export default function CallPage() {
  const hydrated = useHydrated();
  if (!hydrated) return <CallBootScreen />;
  return <CallExperience />;
}

function CallBootScreen() {
  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden bg-teal-deep px-5 text-cream">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -right-24 -top-24 h-[24rem] w-[24rem] rounded-full bg-teal/45" />
        <div className="absolute -bottom-28 -left-24 h-[22rem] w-[22rem] rounded-full bg-teal-mid/60" />
      </div>
      <div role="status" className="relative z-10 flex flex-col items-center gap-4 text-center">
        <Logo tone="light" href={null} />
        <p className="inline-flex items-center gap-2.5 font-display text-lg font-bold text-cream/80">
          <span className="h-2.5 w-2.5 animate-pulse-dot rounded-full bg-butter" />
          Connecting you with Mira…
        </p>
      </div>
    </main>
  );
}

function CallExperience() {
  const router = useRouter();
  const bolna = useBolnaCall();
  const [profile, setProfile] = useState<Profile>(() => loadProfile());
  const [initial] = useState(() => {
    const peekStage = readPeekStage();
    const startedAt = peekStage
      ? Date.now() - (peekStage === "questions" ? 42_000 : peekStage === "matching" ? 96_000 : 152_000)
      : null;
    const elapsed = peekStage === "questions" ? 42 : peekStage === "matching" ? 96 : peekStage === "connected" ? 152 : 0;
    const completed = peekStage === "matching" || peekStage === "connected";
    return { stage: peekStage ?? ("ringing" as Stage), startedAt, elapsed, completed, isPeek: Boolean(peekStage) };
  });
  const [authStatus, setAuthStatus] = useState<"checking" | "authenticated" | "unauthenticated">(
    initial.isPeek ? "authenticated" : "checking",
  );
  const [stage, setStage] = useState<Stage>(initial.stage);
  const [startedAt, setStartedAt] = useState<number | null>(initial.startedAt);
  const [declined, setDeclined] = useState(false);
  const [questionIndex, setQuestionIndex] = useState(initial.completed ? CALL_QUESTIONS.length - 1 : 0);
  const [answers, setAnswers] = useState<CallAnswers>(() => (initial.completed ? resolveAnswers({}) : {}));
  const [elapsed, setElapsed] = useState(initial.elapsed);
  const [muted, setMuted] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [matchFound, setMatchFound] = useState(initial.stage === "connected");
  const [icebreakerIndex, setIcebreakerIndex] = useState(0);
  const [hearts, setHearts] = useState<number[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [liveHandshakeMatch, setLiveHandshakeMatch] = useState<ActiveMatch | null>(null);
  const [liveWaitingForMatch, setLiveWaitingForMatch] = useState(false);
  const [joiningDate, setJoiningDate] = useState(false);

  const heartIdRef = useRef(0);
  const toastTimeoutRef = useRef<number | null>(null);
  const questionHeadingRef = useRef<HTMLHeadingElement>(null);
  const lastFocusedQuestion = useRef<number | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement>(null);
  const handoffStartedRef = useRef(false);

  // Require an authenticated Dash! profile before entering a call (unless using ?peek= preview).
  useEffect(() => {
    if (initial.isPeek) return;
    const controller = new AbortController();
    fetchMe(controller.signal)
      .then((me) => {
        if (!me.authenticated || !me.profile) {
          setAuthStatus("unauthenticated");
          return;
        }
        const hydratedProfile: Profile = {
          user_id: me.user_id ?? undefined,
          phone_number: me.phone_number ? String(me.phone_number) : undefined,
          name: me.profile.name ?? "",
          age: me.profile.age !== undefined ? String(me.profile.age) : "",
          identity: me.profile.identity ?? "",
          seeking: me.profile.seeking ?? "",
          interests: Array.isArray(me.profile.interests) ? me.profile.interests : [],
          intent: me.profile.intent ?? "",
        };
        setProfile(hydratedProfile);
        saveProfile(hydratedProfile);
        setAuthStatus("authenticated");
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setAuthStatus("unauthenticated");
      });
    return () => controller.abort();
  }, [initial.isPeek]);

  const activeStartedAt = stage === "live" ? bolna.connectedAt : startedAt;

  // Call timer runs from the moment the call is answered (or Bolna connects).
  useEffect(() => {
    if (stage === "ringing" || activeStartedAt === null) return;
    const id = window.setInterval(() => {
      setElapsed(Math.max(0, Math.floor((Date.now() - activeStartedAt) / 1000)));
    }, 1000);
    return () => window.clearInterval(id);
  }, [stage, activeStartedAt]);

  // Poll live handshake status while on a Bolna call (or waiting after Call 1 finishes).
  useEffect(() => {
    if (stage !== "live" || liveHandshakeMatch) return;

    let cancelled = false;
    const checkStatus = async () => {
      try {
        const res = await fetch("/api/match/status", { method: "GET", cache: "no-store" });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          status: "idle" | "waiting" | "matched";
          match?: ActiveMatch;
        };
        if (cancelled) return;
        if (data.status === "matched" && data.match) {
          setLiveWaitingForMatch(false);
          setLiveHandshakeMatch(data.match);
        } else if (data.status === "waiting") {
          setLiveWaitingForMatch(true);
        }
      } catch {
        // Ignore transient polling hiccups.
      }
    };

    const id = window.setInterval(() => void checkStatus(), 2500);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [stage, liveHandshakeMatch]);

  // Smooth auto-handoff from Bolna (Mira) into the shared Daily.co audio room.
  useEffect(() => {
    if (!liveHandshakeMatch || handoffStartedRef.current) return;
    handoffStartedRef.current = true;

    const partnerName = liveHandshakeMatch.partner_name || "your match";
    // If Bolna already ended, speak a quick local intro so Phone A also hears Mira's introduction.
    if (bolna.state !== "active" && typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        const utterance = new SpeechSynthesisUtterance(
          `I found ${partnerName} online right now! Connecting you two now.`,
        );
        utterance.rate = 1.02;
        window.speechSynthesis.speak(utterance);
      } catch {
        // Speech synthesis is optional.
      }
    }

    const delayMs = bolna.state === "active" ? 3500 : 2200;
    const timerId = window.setTimeout(() => {
      void (async () => {
        setJoiningDate(true);
        await bolna.endCall();
        router.push(`/date/${liveHandshakeMatch.partner_id}?autojoin=1`);
      })();
    }, delayMs);

    return () => window.clearTimeout(timerId);
  }, [liveHandshakeMatch, bolna, router]);

  // Keep the latest live transcript caption scrolled into view.
  useEffect(() => {
    if (stage === "live" && bolna.transcript.length > 0) {
      transcriptEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [stage, bolna.transcript]);

  // Matching search: short deliberate wait, then reveal Mira's pick.
  useEffect(() => {
    if (stage !== "matching" || matchFound) return;
    const id = window.setTimeout(() => setMatchFound(true), MATCH_SEARCH_MS);
    return () => window.clearTimeout(id);
  }, [stage, matchFound]);

  // Move focus to each new question for keyboard and screen-reader users.
  useEffect(() => {
    if (stage === "questions" && lastFocusedQuestion.current !== questionIndex) {
      lastFocusedQuestion.current = questionIndex;
      questionHeadingRef.current?.focus({ preventScroll: true });
    }
  }, [stage, questionIndex]);

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current !== null) window.clearTimeout(toastTimeoutRef.current);
    };
  }, []);

  const currentQuestion = CALL_QUESTIONS[Math.min(questionIndex, CALL_QUESTIONS.length - 1)];
  const currentAnswer = currentQuestion ? (answers[currentQuestion.id] ?? null) : null;
  const sharedReasons = useMemo(() => getSharedReasons(answers), [answers]);
  const name = firstName(profile.name);
  const isLastQuestion = questionIndex === CALL_QUESTIONS.length - 1;

  let miraCaption = "";
  if (stage === "questions" && currentQuestion) {
    miraCaption = currentAnswer ? MIRA_REACTIONS[currentQuestion.id] : currentQuestion.prompt;
  } else if (stage === "matching") {
    miraCaption = matchFound
      ? "Found her. Maya’s online right now — and I have a good feeling about you two."
      : "Okay, I’ve got a feeling about someone. Give me one sec while I see who’s online…";
  } else if (stage === "connected") {
    miraCaption = `${name}, meet Maya. Maya, this is ${name}. I’ll toss you a prompt — take it from here.`;
  }

  function startDemoCall() {
    setDeclined(false);
    setStartedAt(Date.now());
    setElapsed(0);
    setQuestionIndex(0);
    setAnswers({});
    setIcebreakerIndex(0);
    setMuted(false);
    setSoundOn(true);
    setMatchFound(false);
    setStage("questions");
  }

  function startLiveCall() {
    handoffStartedRef.current = false;
    setLiveHandshakeMatch(null);
    setLiveWaitingForMatch(false);
    setJoiningDate(false);
    setDeclined(false);
    setStartedAt(null);
    setElapsed(0);
    setStage("live");
    // Clear any stale handshake before starting a fresh call with Mira.
    void fetch("/api/match/status", { method: "DELETE" }).catch(() => undefined);
    // Invoked directly inside the click gesture so browser audio playback is allowed.
    void bolna.startCall(buildBolnaUserData(profile));
  }

  async function triggerLiveHandshake() {
    try {
      const res = await fetch("/api/match/status", { method: "POST" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        matched?: boolean;
        waiting?: boolean;
        match?: ActiveMatch;
      };
      if (data.matched && data.match) {
        setLiveWaitingForMatch(false);
        setLiveHandshakeMatch(data.match);
      } else if (data.waiting) {
        setLiveWaitingForMatch(true);
      }
    } catch {
      // Ignore network error; polling keeps trying.
    }
  }

  async function joinMatchedDateNow() {
    if (!liveHandshakeMatch) return;
    handoffStartedRef.current = true;
    setJoiningDate(true);
    await bolna.endCall();
    router.push(`/date/${liveHandshakeMatch.partner_id}?autojoin=1`);
  }

  function acceptCall() {
    if (bolna.availability === "ready") {
      startLiveCall();
      return;
    }
    startDemoCall();
  }

  async function endLiveCall() {
    const liveDuration = bolna.connectedAt !== null ? Math.floor((Date.now() - bolna.connectedAt) / 1000) : elapsed;
    const duration = Math.max(elapsed, liveDuration);
    await bolna.endCall();
    saveRecap({
      profile,
      answers: resolveAnswers(answers),
      durationSeconds: duration,
      matchName: DEMO_MATCH.name,
    });
    router.push("/recap?live=1");
  }

  function saveAndOpenRecap() {
    const liveDuration = bolna.connectedAt !== null ? Math.floor((Date.now() - bolna.connectedAt) / 1000) : elapsed;
    const duration = Math.max(elapsed, liveDuration);
    saveRecap({
      profile,
      answers: resolveAnswers(answers),
      durationSeconds: duration,
      matchName: DEMO_MATCH.name,
    });
    router.push("/recap?live=1");
  }

  function switchToDemoFromLive() {
    void bolna.endCall();
    bolna.resetCall();
    startDemoCall();
  }

  function declineCall() {
    setDeclined(true);
    setStage("ringing");
  }

  function chooseAnswer(option: string) {
    if (!currentQuestion) return;
    setAnswers((current) => ({ ...current, [currentQuestion.id]: option }));
  }

  function goNext() {
    if (!currentAnswer) return;
    if (isLastQuestion) {
      setMatchFound(false);
      setStage("matching");
    } else {
      setQuestionIndex((current) => current + 1);
    }
  }

  function meetMaya() {
    setIcebreakerIndex(0);
    setStage("connected");
  }

  function finishCall() {
    const liveDuration = startedAt !== null ? Math.floor((Date.now() - startedAt) / 1000) : elapsed;
    const duration = Math.max(elapsed, liveDuration);
    saveRecap({
      profile,
      answers: resolveAnswers(answers),
      durationSeconds: duration,
      matchName: DEMO_MATCH.name,
    });
    router.push("/recap");
  }

  function leaveCall() {
    router.push("/");
  }

  function sendWave() {
    const id = ++heartIdRef.current;
    setHearts((current) => [...current, id]);
    setToast("Wave sent to Maya");
    if (toastTimeoutRef.current !== null) window.clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = window.setTimeout(() => setToast(null), 2200);
    window.setTimeout(() => {
      setHearts((current) => current.filter((item) => item !== id));
    }, 1700);
  }

  /* ------------------------------------------------------------------ */
  /* Auth gate — must sign up or log in before starting a call           */
  /* ------------------------------------------------------------------ */
  if (authStatus === "checking") {
    return <CallBootScreen />;
  }

  if (authStatus === "unauthenticated") {
    return (
      <main className="relative min-h-dvh overflow-hidden bg-blush">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute -left-28 top-[22%] h-[24rem] w-[24rem] rounded-full bg-butter/60" />
          <div className="absolute -right-24 -top-24 h-[26rem] w-[26rem] rounded-full bg-blush-soft/55" />
        </div>

        <header className="relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-5 py-5 sm:px-8 sm:py-6">
          <Logo />
          <Link href="/login?next=/call" className="btn btn-line btn-sm">
            Log in
          </Link>
        </header>

        <div className="relative z-10 mx-auto grid w-full max-w-6xl items-center gap-8 px-5 pb-16 pt-4 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:pt-10">
          <div>
            <h1 className="font-display text-[clamp(2.5rem,6vw,4.6rem)] font-black leading-[0.92] tracking-[-0.04em] text-ink">
              Sign up first so Mira saves your answers.
            </h1>
            <p className="mt-4 max-w-[46ch] text-[1.02rem] font-semibold leading-relaxed text-ink/80 sm:text-xl">
              Quick sign-up links your phone number to your Dash! profile — so everything you share on the call shows up
              on your profile automatically.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/signup" className="btn btn-ink btn-lg">
                Sign up for a call
                <ArrowRightIcon size={18} />
              </Link>
              <Link href="/login?next=/call" className="btn btn-line btn-lg">
                Already signed up? Log in
              </Link>
            </div>
          </div>

          <div className="on-dark mx-auto w-full max-w-[400px] rounded-[2.5rem] bg-teal-deep p-6 text-cream shadow-lift sm:p-8">
            <div className="flex items-center gap-3.5">
              <Avatar kind="mira" size={64} className="ring-4 ring-cream/15" />
              <div>
                <p className="font-display text-2xl font-black leading-none text-cream">Mira</p>
                <p className="mt-1 text-sm font-semibold text-cream/70">Your Dash! wingwoman</p>
              </div>
            </div>
            <p className="mt-5 rounded-[1.4rem] bg-cream/10 p-4 font-display text-base font-bold leading-snug text-cream">
              “Create your pass or log in first — that way I’ll already know who you are when I ring you.”
            </p>
          </div>
        </div>
      </main>
    );
  }

  /* ------------------------------------------------------------------ */
  /* Stage 1 — Incoming webcall                                          */
  /* ------------------------------------------------------------------ */
  if (stage === "ringing") {
    return (
      <main className="relative min-h-dvh overflow-hidden bg-blush">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute -left-28 top-[22%] h-[24rem] w-[24rem] rounded-full bg-butter/60" />
          <div className="absolute -right-24 -top-24 h-[26rem] w-[26rem] rounded-full bg-blush-soft/55" />
          <div className="confetti-field absolute bottom-[8%] left-[6%] hidden h-36 w-36 rounded-[2rem] opacity-50 lg:block" />
          <SparkleIcon size={34} className="animate-floaty absolute left-[44%] top-[13%] hidden text-paper lg:block" />
          <HeartIcon size={30} className="animate-floaty absolute bottom-[10%] right-[5%] hidden rotate-12 text-berry/60 lg:block" />
        </div>

        <header className="relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-5 py-5 sm:px-8 sm:py-6">
          <Logo />
          <div className="flex items-center gap-2">
            <span className="pill pill-soft hidden sm:inline-flex">
              <span className={`h-2 w-2 rounded-full ${declined ? "bg-ink/35" : "animate-pulse-dot bg-berry"}`} />
              {declined ? "Call missed" : "Incoming webcall"}
            </span>
            <span className={bolna.availability === "ready" ? "pill bg-mint text-ink" : "pill pill-ink"}>
              {bolna.availability === "ready" ? "Live voice" : "Demo"}
            </span>
          </div>
        </header>

        <div className="relative z-10 mx-auto grid w-full max-w-6xl items-center gap-7 px-5 pb-14 pt-2 sm:px-8 sm:pb-16 lg:grid-cols-[1fr_auto] lg:gap-16 lg:pt-6">
          <div className="animate-rise">
            <h1 className="font-display text-[clamp(2.7rem,7vw,5.4rem)] font-black leading-[0.9] tracking-[-0.04em] text-ink">
              {declined ? (
                "No pressure."
              ) : (
                <>
                  Mira’s calling<span className="text-berry">…</span>
                </>
              )}
            </h1>
            <p className="mt-4 max-w-[46ch] text-[1.02rem] font-semibold leading-relaxed text-ink/80 sm:mt-6 sm:text-xl">
              {declined
                ? "Mira got the hint and stepped away from the phone. Your spot is still saved — she can ring again whenever you’re ready."
                : `${name === "friend" ? "Hey there" : `Hi ${name}`} — your wingwoman is ready when you are. Five easy questions, a few laughs, then she introduces you to someone online who fits.`}
            </p>

            <ul className="mt-7 hidden flex-wrap gap-x-6 gap-y-3 text-[0.95rem] font-bold text-ink/80 lg:flex">
              {["About 3 minutes", "5 quick questions", "Camera off, sound optional"].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-ink text-cream">
                    <CheckIcon size={11} />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="animate-rise delay-1 mx-auto w-full max-w-[400px]">
            {declined ? (
              <div className="rounded-[2.5rem] bg-paper p-6 text-center shadow-lift sm:p-8">
                <div className="relative mx-auto grid h-24 w-24 place-items-center">
                  <Avatar kind="mira" size={90} className="opacity-85" />
                  <span className="absolute -bottom-1 -right-1 grid h-9 w-9 place-items-center rounded-full bg-cream text-ink shadow-soft">
                    <PhoneOffIcon size={17} />
                  </span>
                </div>
                <h2 className="mt-5 font-display text-[1.9rem] font-black leading-none tracking-[-0.03em] text-ink">
                  Mira stepped away.
                </h2>
                <p className="mt-2.5 font-semibold text-ink/65">No hard feelings. Your call pass is still valid.</p>
                <div className="mt-6 space-y-3">
                  <button type="button" onClick={acceptCall} className="btn btn-ink btn-lg w-full">
                    <PhoneIncomingIcon size={19} />
                    Ask Mira to call again
                  </button>
                  <Link href="/signup" className="btn btn-line w-full">
                    Back to sign-up
                  </Link>
                </div>
                <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.12em] text-ink/45">
                  Demo call · no real audio
                </p>
              </div>
            ) : (
              <div className="on-dark relative overflow-hidden rounded-[2.5rem] bg-teal-deep p-5 text-cream shadow-lift sm:rounded-[2.75rem] sm:p-8">
                <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                  <div className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-teal/50" />
                  <div className="absolute -bottom-20 -left-16 h-52 w-52 rounded-full bg-teal-mid/70" />
                  <SparkleIcon size={24} className="absolute left-6 top-[7.75rem] text-butter/80" />
                </div>

                <div className="relative z-10">
                  <div className="flex items-center justify-between gap-3">
                    <span className="pill pill-ghost-light">
                      <PhoneIcon size={13} />
                      Dash! webcall
                    </span>
                    <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-cream/60">
                      <span className="h-2 w-2 animate-pulse-dot rounded-full bg-mint" />
                      Ringing
                    </span>
                  </div>

                  <div className="relative mx-auto my-5 grid h-32 w-32 place-items-center sm:h-40 sm:w-40">
                    <span className="ring-pulse absolute inset-0 rounded-full border-2 border-cream/30" />
                    <span
                      className="ring-pulse absolute inset-0 rounded-full border-2 border-cream/20"
                      style={{ animationDelay: "0.75s" }}
                    />
                    <span
                      className="ring-pulse absolute inset-0 rounded-full border-2 border-cream/12"
                      style={{ animationDelay: "1.5s" }}
                    />
                    <Avatar kind="mira" size={108} className="relative ring-4 ring-cream/15 shadow-deep" />
                  </div>

                  <p className="text-center font-display text-[2rem] font-black leading-none tracking-[-0.02em]">Mira</p>
                  <p className="mt-1.5 text-center text-sm font-semibold text-cream/70">
                    Your wingwoman · calling you
                  </p>

                  <div className="mt-5 flex items-center justify-center gap-1.5" aria-hidden="true">
                    {[0, 1, 2].map((i) => (
                      <span
                        key={i}
                        className="h-2 w-2 rounded-full bg-butter"
                        style={{ animation: `soft-bounce 1.1s ease-in-out ${i * 0.16}s infinite` }}
                      />
                    ))}
                  </div>

                  <div className="mt-5 space-y-2.5">
                    <button type="button" onClick={acceptCall} className="btn btn-cream btn-lg w-full">
                      <PhoneIcon size={19} />
                      Answer call
                    </button>
                    <button type="button" onClick={declineCall} className="btn btn-line-light w-full">
                      <PhoneOffIcon size={17} />
                      Not right now
                    </button>
                  </div>

                  <p className="mt-4 text-center text-xs font-semibold leading-relaxed text-cream/65">
                    Sound on? You’ll also see everything Mira says as captions.
                  </p>
                  <p className="mt-1.5 text-center text-[10px] font-bold uppercase tracking-[0.14em] text-cream/65">
                    {bolna.availability === "ready"
                      ? "Live webcall · microphone required"
                      : "Demo call · simulated · no real audio"}
                  </p>
                  {bolna.availability === "ready" && (
                    <p className="mt-3 text-center">
                      <button
                        type="button"
                        onClick={startDemoCall}
                        className="text-link text-link-light text-xs"
                      >
                        Try the demo flow instead
                      </button>
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    );
  }

  /* ------------------------------------------------------------------ */
  /* Stage 1b — Live Bolna AI voice call                                 */
  /* ------------------------------------------------------------------ */
  if (stage === "live") {
    const isConnecting = bolna.state === "idle" || bolna.state === "connecting" || bolna.state === "ringing";
    const isActive = bolna.state === "active";
    const isRemoteEnded = bolna.state === "ended" && bolna.endReason === "remote-hangup" && !bolna.error;
    const statusLabel = bolna.error
      ? "Call issue"
      : isRemoteEnded
        ? "Call ended"
        : bolna.state === "active"
          ? "Live with Mira"
          : bolna.state === "ringing"
            ? "Ringing Mira…"
            : "Connecting…";
    const pulseScale = 1 + Math.min(0.18, bolna.volumeLevel * 0.22);

    return (
      <main className="on-dark relative min-h-dvh overflow-hidden bg-teal-deep pb-36 text-cream sm:pb-32 lg:pb-28">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute -right-28 -top-28 h-[26rem] w-[26rem] rounded-full bg-teal/40" />
          <div className="absolute -left-32 bottom-[-8rem] h-[24rem] w-[24rem] rounded-full bg-teal-mid/55" />
          <div className="confetti-field-light absolute right-[8%] top-[20%] hidden h-32 w-32 rounded-[2rem] opacity-50 lg:block" />
        </div>

        <header className="relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-5 py-5 sm:px-8">
          <Logo tone="light" href="/" />
          <div className="flex items-center gap-2">
            <span className="pill pill-ghost-light">
              <span
                className={`h-2 w-2 rounded-full ${
                  bolna.error
                    ? "bg-coral"
                    : isActive
                      ? "animate-pulse-dot bg-mint"
                      : isRemoteEnded
                        ? "bg-cream/55"
                        : "animate-pulse-dot bg-butter"
                }`}
              />
              {statusLabel}
            </span>
            {isActive && (
              <span className="pill pill-ghost-light tabular-nums">
                <ClockIcon size={13} />
                {formatDuration(elapsed)}
              </span>
            )}
          </div>
        </header>

        <div className="relative z-10 mx-auto grid w-full max-w-6xl gap-4 px-5 pb-4 pt-1 sm:px-8 lg:grid-cols-[0.86fr_1.14fr] lg:gap-6">
          {/* Mira live voice stage */}
          <aside
            aria-label="Mira live voice call"
            className="on-dark relative overflow-hidden rounded-[2.25rem] bg-teal-mid p-6 text-center shadow-deep ring-1 ring-cream/10 sm:rounded-[2.5rem] sm:p-8 lg:sticky lg:top-6 lg:self-start"
          >
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
              <div className="absolute -right-20 -top-20 h-56 w-56 rounded-full bg-teal/50" />
              <div className="absolute -bottom-24 -left-20 h-56 w-56 rounded-full bg-teal-deep/50" />
            </div>

            <div className="relative z-10">
              <div className="relative mx-auto my-4 grid h-36 w-36 place-items-center sm:my-6 sm:h-44 sm:w-44">
                <span
                  aria-hidden="true"
                  className="absolute inset-2 rounded-full bg-butter/20 transition-transform duration-100"
                  style={{ transform: `scale(${pulseScale})` }}
                />
                {isConnecting && !bolna.error && (
                  <span className="ring-pulse absolute inset-0 rounded-full border-2 border-cream/30" />
                )}
                <Avatar kind="mira" size={116} className="relative shadow-deep ring-4 ring-cream/20" />
                <span className="absolute bottom-3 right-3 grid h-9 w-9 place-items-center rounded-full bg-butter text-ink shadow-soft">
                  {isActive ? <SoundWave bars={3} className="text-ink" /> : <SparkleIcon size={15} />}
                </span>
              </div>

              <h1 className="font-display text-[2rem] font-black leading-none tracking-[-0.02em] text-cream">
                Mira
              </h1>
              <p className="mt-2 text-sm font-semibold text-cream/75">
                {bolna.error
                  ? "Hit a snag connecting your call"
                  : isRemoteEnded
                    ? "Wrapped up your call"
                    : isActive
                      ? "Your wingwoman · listening live"
                      : "Connecting your browser microphone…"}
              </p>

              <div className="mt-5 flex items-center justify-center gap-2">
                <span className="pill pill-ghost-light text-[11px]">
                  <MicIcon size={13} />
                  {bolna.muted ? "Mic muted" : "Mic active"}
                </span>
                {bolna.runId && (
                  <span className="pill pill-ghost-light text-[11px] tabular-nums">
                    ID {bolna.runId.slice(0, 8)}
                  </span>
                )}
              </div>

              <p className="mt-4 text-[11px] font-semibold text-cream/65">
                {isActive
                  ? "Speak naturally — live captions appear beside you."
                  : "Audio stays in your browser over encrypted WebRTC."}
              </p>
            </div>
          </aside>

          {/* Live transcript / error / ended card */}
          <section
            aria-label="Call transcript and status"
            className="flex min-h-[26rem] flex-col rounded-[2.25rem] bg-paper p-5 text-ink shadow-candy sm:rounded-[2.5rem] sm:p-8"
          >
            {liveHandshakeMatch ? (
              <div className="my-auto py-4 text-center">
                <span className="pill mx-auto bg-mint text-ink">
                  <SparkleIcon size={13} className="text-berry" />
                  Live match found
                </span>
                <h2 className="mt-4 font-display text-[clamp(1.9rem,3.6vw,2.6rem)] font-black leading-[1.02] tracking-[-0.03em] text-ink">
                  Meet {liveHandshakeMatch.partner_name}
                  {liveHandshakeMatch.partner_age ? `, ${liveHandshakeMatch.partner_age}` : ""}.
                </h2>
                <p className="mx-auto mt-3 max-w-[44ch] text-[0.98rem] font-semibold leading-relaxed text-ink/75">
                  {liveHandshakeMatch.partner_summary
                    ? `“${liveHandshakeMatch.partner_summary}”`
                    : `Mira found ${liveHandshakeMatch.partner_name} online right now. Handing you both over to your private voice date…`}
                </p>
                <div className="mt-7 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    disabled={joiningDate}
                    onClick={() => void joinMatchedDateNow()}
                    className="btn btn-ink btn-lg"
                  >
                    <PhoneIcon size={18} />
                    {joiningDate ? "Connecting…" : `Join ${liveHandshakeMatch.partner_name} now`}
                    <ArrowRightIcon size={18} />
                  </button>
                </div>
              </div>
            ) : bolna.error ? (
              <div className="my-auto py-4">
                <span className="pill bg-blush-soft text-danger">
                  <PhoneOffIcon size={13} />
                  Connection issue
                </span>
                <h2 className="mt-4 font-display text-[clamp(1.8rem,3.4vw,2.4rem)] font-black leading-[1.02] tracking-[-0.03em] text-ink">
                  Couldn’t connect the call.
                </h2>
                <p className="mt-3 max-w-[46ch] text-[0.98rem] font-semibold leading-relaxed text-ink/75">
                  {describeBolnaError(bolna.error)}
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <button type="button" onClick={startLiveCall} className="btn btn-ink btn-lg">
                    <RefreshIcon size={18} />
                    Try again
                  </button>
                  <button type="button" onClick={switchToDemoFromLive} className="btn btn-line btn-lg">
                    Continue in demo mode
                  </button>
                </div>
              </div>
            ) : isRemoteEnded ? (
              <div className="my-auto py-4">
                <span className={`pill ${liveWaitingForMatch ? "bg-butter text-ink" : "bg-mint text-ink"}`}>
                  {liveWaitingForMatch ? (
                    <span className="h-2 w-2 animate-pulse-dot rounded-full bg-berry" />
                  ) : (
                    <CheckIcon size={13} />
                  )}
                  {liveWaitingForMatch ? "Waiting for a match online" : "Call complete"}
                </span>
                <h2 className="mt-4 font-display text-[clamp(1.8rem,3.4vw,2.4rem)] font-black leading-[1.02] tracking-[-0.03em] text-ink">
                  {liveWaitingForMatch
                    ? "Hang tight — Mira’s scanning the line."
                    : `Good chat, ${name === "friend" ? "you" : name}.`}
                </h2>
                <p className="mt-3 max-w-[46ch] text-[0.98rem] font-semibold leading-relaxed text-ink/75">
                  {liveWaitingForMatch
                    ? "Your profile is saved and you’re live in the queue. The second a compatible dater finishes their call, Mira will introduce you both and connect you automatically."
                    : "Mira ended the call. Check out your recap, wait for a live match, or ring her again."}
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  {!liveWaitingForMatch && (
                    <button type="button" onClick={() => void triggerLiveHandshake()} className="btn btn-ink btn-lg">
                      <UsersIcon size={18} />
                      Wait for a live match
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={saveAndOpenRecap}
                    className={liveWaitingForMatch ? "btn btn-line btn-lg" : "btn btn-line btn-lg"}
                  >
                    See your recap
                    <ArrowRightIcon size={18} />
                  </button>
                  <button type="button" onClick={startLiveCall} className="btn btn-line btn-lg">
                    <PhoneIcon size={18} />
                    Call Mira again
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-display text-[1.45rem] font-black leading-none tracking-[-0.02em] text-ink">
                    Live captions
                  </h2>
                  <span className="pill bg-cream text-ink">
                    <WaveIcon size={13} className="text-berry" />
                    {isActive ? "Listening" : "Starting"}
                  </span>
                </div>

                <div
                  aria-live="polite"
                  className="mt-5 flex max-h-[26rem] flex-1 flex-col gap-3 overflow-y-auto pr-1"
                >
                  {bolna.transcript.length === 0 ? (
                    <div className="my-auto rounded-[1.75rem] bg-cream px-5 py-8 text-center">
                      <p className="font-display text-lg font-extrabold text-ink">
                        {isActive ? "Say hi — Mira is listening." : "Warming up your call with Mira…"}
                      </p>
                      <p className="mt-2 text-sm font-semibold text-ink/65">
                        {isActive
                          ? "Both sides of the conversation will appear right here as you talk."
                          : "Allow microphone access if your browser asks."}
                      </p>
                    </div>
                  ) : (
                    bolna.transcript.map((line) => (
                      <div
                        key={line.id}
                        className={`max-w-[88%] rounded-[1.4rem] px-4 py-3 text-[0.95rem] font-semibold leading-snug ${
                          line.role === "assistant"
                            ? "self-start rounded-tl-md bg-teal-deep text-cream"
                            : "self-end rounded-tr-md bg-butter text-ink"
                        } ${line.interim ? "opacity-80" : ""}`}
                      >
                        <p
                          className={`text-[10px] font-bold uppercase tracking-[0.12em] ${
                            line.role === "assistant" ? "text-cream/65" : "text-ink/60"
                          }`}
                        >
                          {line.role === "assistant" ? "Mira" : "You"}
                        </p>
                        <p className="mt-1">{line.text}</p>
                      </div>
                    ))
                  )}
                  <div ref={transcriptEndRef} />
                </div>
              </>
            )}
          </section>
        </div>

        {/* Floating live call controls */}
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4 pb-4 sm:pb-6">
          <div className="pointer-events-auto mx-auto flex w-fit max-w-full items-center gap-1.5 rounded-full bg-paper p-2 text-ink shadow-lift ring-1 ring-ink/5 sm:gap-2 sm:p-2.5">
            <button
              type="button"
              aria-pressed={bolna.muted}
              disabled={!isActive}
              onClick={bolna.toggleMute}
              className="inline-flex min-h-11 items-center gap-2 rounded-full px-3.5 font-display text-sm font-bold text-ink transition-colors hover:bg-cream disabled:opacity-45 sm:px-4"
            >
              {bolna.muted ? <MicOffIcon size={18} /> : <MicIcon size={18} />}
              {bolna.muted ? "Unmute" : "Mute"}
            </button>
            <span className="h-6 w-px bg-ink/10" aria-hidden="true" />
            <button
              type="button"
              onClick={() => void triggerLiveHandshake()}
              className="inline-flex min-h-11 items-center gap-2 rounded-full px-3.5 font-display text-sm font-bold text-ink transition-colors hover:bg-butter-soft sm:px-4"
            >
              <UsersIcon size={17} className="text-berry" />
              {liveWaitingForMatch ? "Waiting…" : "Find match"}
            </button>
            <span className="h-6 w-px bg-ink/10" aria-hidden="true" />
            <button type="button" onClick={endLiveCall} className="btn btn-danger btn-sm min-h-11 px-4 sm:px-5">
              <PhoneOffIcon size={16} />
              End call
            </button>
          </div>
        </div>
      </main>
    );
  }

  /* ------------------------------------------------------------------ */
  /* Stage 4 — Connected three-way call                                  */
  /* ------------------------------------------------------------------ */
  if (stage === "connected") {
    return (
      <main className="on-dark relative min-h-dvh overflow-hidden bg-teal-deep pb-36 text-cream sm:pb-32 lg:pb-28">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute -right-28 -top-28 h-[26rem] w-[26rem] rounded-full bg-teal/40" />
          <div className="absolute -left-32 bottom-[-8rem] h-[24rem] w-[24rem] rounded-full bg-teal-mid/55" />
          <div className="confetti-field-light absolute right-[8%] top-[20%] hidden h-32 w-32 rounded-[2rem] opacity-50 lg:block" />
        </div>

        <header className="relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-5 py-5 sm:px-8">
          <Logo tone="light" href="/" />
          <div className="flex items-center gap-2">
            <span className="pill pill-ghost-light hidden sm:inline-flex">
              <span className="h-2 w-2 animate-pulse-dot rounded-full bg-mint" />
              On a date · 3 on the line
            </span>
            <span className="pill pill-ghost-light tabular-nums">
              <ClockIcon size={13} />
              {formatDuration(elapsed)}
            </span>
          </div>
        </header>

        <div className="relative z-10 mx-auto grid w-full max-w-6xl gap-4 px-5 pb-4 pt-1 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-6">
          {/* Maya's stage tile */}
          <section
            aria-label={`${DEMO_MATCH.name} on the call`}
            className="relative flex flex-col overflow-hidden rounded-[2.5rem] bg-mint p-4 text-ink shadow-lift sm:min-h-[28rem] sm:p-7"
          >
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
              <div className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-mint-bright/45" />
              <div className="absolute -bottom-24 -left-16 h-60 w-60 rounded-full bg-paper/35" />
              <div className="confetti-field absolute left-7 top-20 h-24 w-24 rounded-2xl opacity-35" />
            </div>

            <div className="relative z-10 flex items-center justify-between gap-3">
              <span className="pill bg-paper/80 text-ink">
                <span className="h-2 w-2 rounded-full bg-success" />
                {DEMO_MATCH.name} · {DEMO_MATCH.pronouns}
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink/65">
                <SoundWave bars={4} className="text-berry" />
                On the line
              </span>
            </div>

            <div className="relative z-10 mx-auto my-3 grid h-[10rem] w-[10rem] place-items-center sm:my-5 sm:h-[15rem] sm:w-[15rem]">
              <div className="absolute inset-0 rounded-full bg-paper/55" />
              <div className="absolute inset-2 animate-spin-slow rounded-full border-2 border-dashed border-ink/15" />
              <span className="sm:hidden">
                <Avatar kind="maya" size={152} className="relative shadow-candy ring-4 ring-paper/80" />
              </span>
              <span className="hidden sm:block">
                <Avatar kind="maya" size={196} className="relative shadow-candy ring-4 ring-paper/80" />
              </span>
              <span className="absolute left-0 top-5 grid h-10 w-10 -rotate-12 place-items-center rounded-2xl bg-paper text-berry shadow-soft">
                <HeartIcon size={17} />
              </span>
              <span className="absolute bottom-4 right-0 grid h-9 w-9 rotate-12 place-items-center rounded-full bg-butter text-ink shadow-soft">
                <SparkleIcon size={16} />
              </span>
            </div>

            <div className="relative z-10 mt-auto max-w-[58%] sm:max-w-[60%]">
              <h1 className="font-display text-[clamp(1.9rem,3.6vw,2.6rem)] font-black leading-[0.95] tracking-[-0.03em] text-ink">
                {DEMO_MATCH.name}, {DEMO_MATCH.age}
              </h1>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {DEMO_MATCH.tags.map((tag) => (
                  <span key={tag} className="rounded-full bg-paper/75 px-2.5 py-1 text-[11px] font-bold text-ink/80">
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Floating hearts from the wave button */}
            {hearts.map((id, index) => (
              <span
                key={id}
                aria-hidden="true"
                className="animate-heart-drift pointer-events-none absolute z-30"
                style={{
                  left: `${34 + (index % 4) * 9}%`,
                  bottom: "32%",
                  color: index % 2 === 0 ? "var(--color-berry)" : "var(--color-paper)",
                }}
              >
                <HeartIcon size={index % 2 === 0 ? 26 : 20} />
              </span>
            ))}

            {/* Your picture-in-picture tile */}
            <div className="absolute bottom-4 right-4 z-20 w-[7.25rem] rotate-[2deg] rounded-[1.5rem] bg-lavender-soft p-3 text-ink shadow-candy ring-4 ring-paper/75 sm:w-[8.75rem]">
              <div className="flex items-center gap-2.5">
                <div className="relative shrink-0">
                  <Avatar kind="you" size={44} className="ring-2 ring-paper" />
                  <span
                    className={`absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-full ring-2 ring-paper ${
                      muted ? "bg-blush text-ink" : "bg-paper text-ink"
                    }`}
                  >
                    {muted ? <MicOffIcon size={11} /> : <MicIcon size={11} />}
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="font-display text-[0.95rem] font-extrabold leading-none">You</p>
                  <p className="mt-1 text-[10px] font-bold text-ink/55">{muted ? "Muted" : "Mic on"}</p>
                </div>
              </div>
            </div>
          </section>

          {/* Side column */}
          <div className="flex flex-col gap-4">
            {/* Mira host card */}
            <section
              aria-label="Mira, your host"
              className="relative overflow-hidden rounded-[2.25rem] bg-teal-mid p-4 shadow-deep ring-1 ring-cream/10 sm:p-6"
            >
              <div aria-hidden="true" className="pointer-events-none absolute -right-14 -top-16 h-44 w-44 rounded-full bg-teal/45" />
              <div className="relative z-10 flex items-start gap-3.5">
                <div className="relative shrink-0">
                  <Avatar kind="mira" size={62} className="ring-4 ring-cream/15" />
                  <span className="absolute -bottom-1 -right-1 grid h-6 w-6 place-items-center rounded-full bg-butter text-ink shadow-soft">
                    <SparkleIcon size={11} />
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-display text-[1.05rem] font-extrabold leading-none text-cream">
                      Mira <span className="font-body text-xs font-semibold text-cream/60">· hosting</span>
                    </p>
                    {soundOn ? (
                      <SoundWave bars={4} className="text-butter" />
                    ) : (
                      <VolumeOffIcon size={16} className="text-cream/55" />
                    )}
                  </div>
                  <p
                    aria-live="polite"
                    className="mt-2.5 rounded-[1.25rem] rounded-tl-md bg-teal-deep/75 px-3.5 py-3 text-[0.95rem] font-semibold leading-snug text-cream"
                  >
                    “{miraCaption}”
                  </p>
                </div>
              </div>
              <p className="relative z-10 mt-3 pl-[4.75rem] text-[10px] font-bold uppercase tracking-[0.12em] text-cream/65">
                Demo call · taps stand in for voice
              </p>
            </section>

            {/* Icebreaker card */}
            <section
              aria-labelledby="icebreaker-title"
              className="relative overflow-hidden rounded-[2.25rem] bg-butter p-4 text-ink shadow-candy sm:p-6"
            >
              <div className="flex items-center justify-between gap-3">
                <h2 id="icebreaker-title" className="flex items-center gap-2 font-display text-[1.02rem] font-extrabold text-ink">
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-paper text-berry">
                    <HeartIcon size={13} />
                  </span>
                  Mira’s icebreaker
                </h2>
                <span className="shrink-0 text-xs font-extrabold tabular-nums text-ink/50">
                  {icebreakerIndex + 1} / {ICEBREAKERS.length}
                </span>
              </div>
              <p
                key={icebreakerIndex}
                className="animate-pop mt-3 font-display text-[clamp(1.3rem,4.6vw,1.8rem)] font-black leading-[1.1] tracking-[-0.025em] text-ink sm:mt-4"
              >
                “{ICEBREAKERS[icebreakerIndex]}”
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 sm:mt-5">
                <p className="text-xs font-semibold text-ink/60">Answer it, or ask Mira for a different one.</p>
                <button
                  type="button"
                  onClick={() => setIcebreakerIndex((current) => (current + 1) % ICEBREAKERS.length)}
                  className="btn btn-ink btn-sm shrink-0"
                >
                  <RefreshIcon size={15} />
                  New prompt
                </button>
              </div>
            </section>

            {/* Why Mira picked Maya */}
            <section
              aria-label="Why Mira picked Maya"
              className="rounded-[2rem] bg-cream/8 p-4 text-cream ring-1 ring-cream/10"
            >
              <p className="text-[11px] font-bold uppercase tracking-[0.13em] text-cream/55">Why Mira picked Maya</p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {sharedReasons.map((reason) => (
                  <span key={reason.label} className="rounded-full bg-teal-mid px-3 py-1.5 text-xs font-bold text-cream">
                    {reason.label}
                  </span>
                ))}
              </div>
              <p className="mt-2.5 text-xs font-semibold text-cream/55">{sharedReasons[0].text}</p>
            </section>
          </div>
        </div>

        {/* Floating control dock */}
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4 pb-4 sm:pb-6">
          <div className="pointer-events-auto mx-auto flex w-fit max-w-full items-center gap-1.5 rounded-full bg-paper p-2 text-ink shadow-lift ring-1 ring-ink/5 sm:gap-2 sm:p-2.5">
            <button
              type="button"
              aria-pressed={muted}
              onClick={() => setMuted((current) => !current)}
              className="inline-flex min-h-11 items-center gap-2 rounded-full px-3.5 font-display text-sm font-bold text-ink transition-colors hover:bg-cream sm:px-4"
            >
              {muted ? <MicOffIcon size={18} /> : <MicIcon size={18} />}
              {muted ? "Unmute" : "Mute"}
            </button>
            <span className="h-6 w-px bg-ink/10" aria-hidden="true" />
            <button
              type="button"
              onClick={sendWave}
              className="inline-flex min-h-11 items-center gap-2 rounded-full px-3.5 font-display text-sm font-bold text-ink transition-colors hover:bg-blush-soft sm:px-4"
            >
              <HeartIcon size={17} className="text-berry" />
              Wave
            </button>
            <span className="h-6 w-px bg-ink/10" aria-hidden="true" />
            <button type="button" onClick={finishCall} className="btn btn-danger btn-sm min-h-11 px-4 sm:px-5">
              <PhoneOffIcon size={16} />
              End date
            </button>
          </div>
        </div>

        {toast && (
          <div
            role="status"
            className="animate-pop fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full bg-ink px-4 py-2 font-display text-sm font-bold text-cream shadow-lift"
          >
            {toast}
          </div>
        )}
      </main>
    );
  }

  /* ------------------------------------------------------------------ */
  /* Stages 2 & 3 — Questions with Mira, then matching                   */
  /* ------------------------------------------------------------------ */
  return (
    <main className="on-dark relative min-h-dvh overflow-hidden bg-teal-deep text-cream">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -right-32 -top-32 h-[28rem] w-[28rem] rounded-full bg-teal/40" />
        <div className="absolute -left-32 bottom-[-10rem] h-[26rem] w-[26rem] rounded-full bg-teal-mid/50" />
        <div className="confetti-field-light absolute bottom-[12%] right-[6%] hidden h-32 w-32 rounded-[2rem] opacity-40 lg:block" />
      </div>

      <header className="relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-5 py-4 sm:px-8 sm:py-5">
        <Logo tone="light" href="/" />
        <span className="pill pill-ghost-light hidden md:inline-flex">
          <WaveIcon size={13} />
          Demo call · taps stand in for voice
        </span>
        <button type="button" onClick={leaveCall} className="btn btn-line-light btn-sm">
          <PhoneOffIcon size={16} />
          Leave call
        </button>
      </header>

      <div className="relative z-10 mx-auto grid w-full max-w-6xl gap-4 px-5 pb-12 pt-1 sm:px-8 sm:gap-5 lg:grid-cols-[0.86fr_1.14fr] lg:gap-6">
        {/* Mira panel */}
        <aside
          aria-label="Mira, your voice wingwoman"
          className="on-dark relative overflow-hidden rounded-[2.25rem] bg-teal-mid p-4 shadow-deep ring-1 ring-cream/10 sm:rounded-[2.5rem] sm:p-7 lg:sticky lg:top-6 lg:self-start"
        >
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="absolute -right-20 -top-20 h-56 w-56 rounded-full bg-teal/50" />
            <div className="absolute -bottom-24 -left-20 h-56 w-56 rounded-full bg-teal-deep/50" />
          </div>

          <div className="relative z-10">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="pill pill-ghost-light px-3 py-1.5 text-[11px]">
                  <span className="h-2 w-2 animate-pulse-dot rounded-full bg-mint" />
                  {stage === "matching" ? "Matching" : "On the line"}
                </span>
                <span className="pill pill-ghost-light px-3 py-1.5 text-[11px] tabular-nums">
                  <ClockIcon size={13} />
                  {formatDuration(elapsed)}
                </span>
              </div>
              <button
                type="button"
                aria-pressed={soundOn}
                aria-label={soundOn ? "Turn call sound off" : "Turn call sound on"}
                onClick={() => setSoundOn((current) => !current)}
                className="grid h-10 w-10 place-items-center rounded-full bg-cream/10 text-cream transition-colors hover:bg-cream/20"
              >
                {soundOn ? <VolumeIcon size={18} /> : <VolumeOffIcon size={18} />}
              </button>
            </div>

            <div className="relative mx-auto my-6 hidden h-32 w-32 place-items-center sm:grid">
              <span className="ring-pulse absolute inset-0 rounded-full border-2 border-cream/25" />
              <span
                className="ring-pulse absolute inset-0 rounded-full border-2 border-cream/15"
                style={{ animationDelay: "0.85s" }}
              />
              <Avatar kind="mira" size={112} className="relative ring-4 ring-cream/15" />
              <span className="absolute -right-1 top-1 grid h-8 w-8 rotate-12 place-items-center rounded-xl bg-butter text-ink shadow-soft">
                <SparkleIcon size={14} />
              </span>
            </div>

            <p className="hidden text-center font-display text-[1.6rem] font-black leading-none tracking-[-0.02em] text-cream sm:block">
              Mira
            </p>
            <p className="mt-1 hidden text-center text-xs font-semibold text-cream/65 sm:block">
              Your wingwoman · still on the line
            </p>

            <div
              aria-live="polite"
              className="mt-3 rounded-[1.6rem] border border-cream/10 bg-teal-deep/70 p-4 sm:mt-5"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-cream/55">Mira says</span>
                {soundOn ? (
                  <SoundWave bars={4} className="text-butter" />
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-cream/50">
                    <VolumeOffIcon size={13} />
                    Sound off
                  </span>
                )}
              </div>
              <div className="mt-2 flex items-start gap-3">
                <span className="mt-0.5 shrink-0 sm:hidden">
                  <Avatar kind="mira" size={46} className="ring-[3px] ring-butter/80" />
                </span>
                <p className="min-w-0 flex-1 font-display text-[1.05rem] font-bold leading-[1.3] text-cream sm:text-[1.18rem]">
                  “{miraCaption}”
                </p>
              </div>
            </div>

            <p className="mt-3 hidden text-center text-[11px] font-semibold text-cream/65 sm:block">
              {soundOn ? "Sound on — captions always stay on." : "Sound off — captions always stay on."}
            </p>
          </div>
        </aside>

        {/* Question or matching panel */}
        {stage === "questions" && currentQuestion ? (
          <section
            aria-labelledby="question-heading"
            className="animate-pop relative rounded-[2.25rem] bg-paper p-5 text-ink shadow-candy sm:rounded-[2.5rem] sm:p-8"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="pill bg-blush-soft text-ink">
                Question {questionIndex + 1} of {CALL_QUESTIONS.length}
              </span>
              <div className="flex gap-1.5" aria-hidden="true">
                {CALL_QUESTIONS.map((question, index) => (
                  <span
                    key={question.id}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      index < questionIndex
                        ? "w-5 bg-berry"
                        : index === questionIndex
                          ? "w-8 bg-ink"
                          : "w-5 bg-ink/12"
                    }`}
                  />
                ))}
              </div>
            </div>

            <div key={currentQuestion.id} className="animate-rise">
              <h2
                ref={questionHeadingRef}
                id="question-heading"
                tabIndex={-1}
                className="mt-4 font-display text-[clamp(1.8rem,3.4vw,2.55rem)] font-black leading-[1.03] tracking-[-0.03em] text-ink outline-none sm:mt-5"
              >
                {currentQuestion.prompt}
              </h2>
              <p className="mt-3 text-[0.95rem] font-semibold text-ink/60">
                Go with your first instinct. Tap the answer that sounds most like you.
              </p>

              <div role="radiogroup" aria-labelledby="question-heading" className="mt-5 space-y-2.5 sm:mt-6">
                {currentQuestion.options.map((option) => (
                  <label key={option} className="choice answer-choice">
                    <input
                      type="radio"
                      name={`question-${currentQuestion.id}`}
                      value={option}
                      className="choice-input"
                      checked={currentAnswer === option}
                      onChange={() => chooseAnswer(option)}
                    />
                    <span className="choice-face">
                      <span>{option}</span>
                      <span className="answer-dot" aria-hidden="true">
                        <CheckIcon size={13} />
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:mt-7 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-center gap-2 text-xs font-semibold text-ink/50">
                <MicIcon size={15} className="shrink-0" />
                In the real call you can say it out loud. Here, taps stand in.
              </p>
              <button
                type="button"
                onClick={goNext}
                disabled={!currentAnswer}
                className="btn btn-ink btn-lg w-full shrink-0 sm:w-auto"
              >
                {isLastQuestion ? "See who’s online" : "Next question"}
                {isLastQuestion ? <SparkleIcon size={17} /> : <ArrowRightIcon size={19} />}
              </button>
            </div>
          </section>
        ) : (
          <section
            aria-label="Mira is finding your match"
            aria-live="polite"
            className="animate-pop relative rounded-[2.25rem] bg-paper p-5 text-ink shadow-candy sm:rounded-[2.5rem] sm:p-8"
          >
            {!matchFound ? (
              <div className="flex min-h-[26rem] flex-col items-center justify-center py-6 text-center">
                <div className="relative grid h-28 w-28 place-items-center">
                  <div className="absolute inset-0 animate-spin-slow rounded-full border-2 border-dashed border-berry/35" />
                  <span className="ring-pulse absolute inset-0 rounded-full border-2 border-berry/20" />
                  <div className="relative grid h-20 w-20 place-items-center rounded-full bg-blush-soft">
                    <Avatar kind="you" size={64} className="ring-4 ring-paper" />
                  </div>
                  <span className="absolute -right-1 top-1 grid h-8 w-8 place-items-center rounded-full bg-butter text-ink shadow-soft">
                    <SparkleIcon size={14} />
                  </span>
                </div>
                <h2 className="mt-6 font-display text-[clamp(1.9rem,3.4vw,2.5rem)] font-black leading-[1.02] tracking-[-0.03em] text-ink">
                  Checking who’s online…
                </h2>
                <p className="mt-3 max-w-[38ch] text-[0.98rem] font-semibold leading-relaxed text-ink/65">
                  Mira’s lining up your answers with whoever’s on the line right now. Give her a second.
                </p>

                <div className="mt-7 w-full max-w-xs space-y-2.5" aria-hidden="true">
                  {[76, 58, 68].map((width, index) => (
                    <div key={width} className="flex items-center gap-3 rounded-2xl bg-cream p-2.5">
                      <span className="h-10 w-10 shrink-0 animate-pulse rounded-full bg-blush-soft" />
                      <span className="flex-1 space-y-1.5">
                        <span
                          className="block h-2.5 animate-pulse rounded-full bg-ink/12"
                          style={{ width: `${width}%` }}
                        />
                        <span
                          className="block h-2.5 animate-pulse rounded-full bg-ink/8"
                          style={{ width: `${width - 22}%`, animationDelay: `${index * 120}ms` }}
                        />
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-6 h-2 w-full max-w-xs overflow-hidden rounded-full bg-ink/8" aria-hidden="true">
                  <span className="search-sweep block h-full w-1/2 rounded-full bg-berry" />
                </div>
              </div>
            ) : (
              <div className="animate-pop">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="pill bg-mint text-ink">
                    <span className="h-2 w-2 rounded-full bg-success" />
                    Online now
                  </span>
                  <span className="pill bg-butter-soft text-ink">
                    <HeartIcon size={12} className="text-berry" />
                    Mira’s pick
                  </span>
                </div>

                <h2 className="mt-4 font-display text-[clamp(2.1rem,4vw,2.9rem)] font-black leading-[0.96] tracking-[-0.035em] text-ink">
                  Maya, {DEMO_MATCH.age}.
                </h2>
                <p className="mt-1.5 text-sm font-bold text-ink/55">
                  {DEMO_MATCH.pronouns} · online and waiting on the line
                </p>

                <div className="mt-5 flex items-start gap-4 rounded-[1.75rem] bg-mint/55 p-4">
                  <Avatar kind="maya" size={84} className="shrink-0 ring-4 ring-paper" />
                  <div className="min-w-0">
                    <div className="flex flex-wrap gap-1.5">
                      {DEMO_MATCH.tags.map((tag) => (
                        <span key={tag} className="rounded-full bg-paper/80 px-2.5 py-1 text-[11px] font-bold text-ink/80">
                          {tag}
                        </span>
                      ))}
                    </div>
                    <p className="mt-2.5 font-display text-[1.02rem] font-bold leading-snug text-ink">
                      “{DEMO_MATCH.opener}”
                    </p>
                  </div>
                </div>

                <h3 className="mt-6 font-display text-[1.1rem] font-extrabold tracking-[-0.01em] text-ink">
                  Why Mira thinks you two click
                </h3>
                <ul className="mt-3 space-y-2">
                  {sharedReasons.map((reason, index) => (
                    <li key={reason.label} className="flex items-start gap-3 rounded-[1.35rem] bg-cream px-3.5 py-3">
                      <span
                        className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full ${
                          ["bg-blush-soft text-berry", "bg-butter text-ink", "bg-lavender-soft text-lavender-deep"][index % 3]
                        }`}
                      >
                        {index === 0 ? <HeartIcon size={14} /> : index === 1 ? <StarIcon size={15} /> : <SparkleIcon size={15} />}
                      </span>
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink/50">{reason.label}</p>
                        <p className="mt-0.5 text-[0.95rem] font-bold leading-snug text-ink/85">{reason.text}</p>
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="flex items-start gap-2 text-xs font-semibold leading-relaxed text-ink/55">
                    <UsersIcon size={16} className="mt-0.5 shrink-0" />
                    Demo match · sample profile, reasons built from your taps. Mira stays on the line the whole time.
                  </p>
                  <button type="button" onClick={meetMaya} className="btn btn-ink btn-lg w-full shrink-0 sm:w-auto">
                    Meet Maya on the call
                    <ArrowRightIcon size={19} />
                  </button>
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
