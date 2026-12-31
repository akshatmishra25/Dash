"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Avatar } from "@/components/avatars";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  ClockIcon,
  HeartIcon,
  MicIcon,
  MicOffIcon,
  PhoneIcon,
  PhoneOffIcon,
  RefreshIcon,
  SoundWave,
  SparkleIcon,
} from "@/components/icons";
import { Logo } from "@/components/logo";
import { ICEBREAKERS, formatDuration, type HingeAnswer } from "@/lib/demo";
import { useDailyCall } from "@/lib/use-daily-call";

const DATE_DURATION_SECONDS = 5 * 60;

type RoomPartner = {
  user_id: string;
  name: string;
  age: number | string | null;
  city: string | null;
  identity: string | null;
  intent: string | null;
  interests: string[];
  summary: string | null;
  hinge_answers: HingeAnswer[];
};

type RoomPayload = {
  room_url: string;
  room_name: string;
  token: string;
  self_name: string;
  partner: RoomPartner;
};

export default function DateRoomPage() {
  return (
    <Suspense fallback={<DateBootScreen />}>
      <DateRoomExperience />
    </Suspense>
  );
}

function DateBootScreen() {
  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden bg-teal-deep px-5 text-cream">
      <div role="status" className="relative z-10 flex flex-col items-center gap-4 text-center">
        <Logo tone="light" href={null} />
        <p className="inline-flex items-center gap-2.5 font-display text-lg font-bold text-cream/80">
          <span className="h-2.5 w-2.5 animate-pulse-dot rounded-full bg-butter" />
          Preparing your date room…
        </p>
      </div>
    </main>
  );
}

function DateRoomExperience() {
  const router = useRouter();
  const params = useParams<{ partnerId: string }>();
  const searchParams = useSearchParams();
  const partnerId = params?.partnerId ?? "";
  const shouldAutoJoin = searchParams.get("autojoin") === "1";

  const daily = useDailyCall();
  const [room, setRoom] = useState<RoomPayload | null>(null);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "unauth" | "unconfigured" | "error">("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [icebreakerIndex, setIcebreakerIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(DATE_DURATION_SECONDS);
  const [hearts, setHearts] = useState<number[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const heartIdRef = useRef(0);
  const toastTimeoutRef = useRef<number | null>(null);
  const didAutoJoinRef = useRef(false);

  useEffect(() => {
    if (!partnerId) return;
    const controller = new AbortController();

    fetch("/api/date-room", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ partner_id: partnerId }),
      signal: controller.signal,
    })
      .then(async (response) => {
        const data = (await response.json()) as RoomPayload & { error?: string; code?: string };
        if (response.status === 401) {
          setLoadState("unauth");
          return;
        }
        if (response.status === 503 && data.code === "not_configured") {
          setLoadError(data.error ?? "Daily.co is not configured yet.");
          setLoadState("unconfigured");
          return;
        }
        if (!response.ok) {
          setLoadError(data.error ?? "Could not prepare the voice date room.");
          setLoadState("error");
          return;
        }
        setRoom(data);
        setLoadState("ready");
      })
      .catch((fetchError: unknown) => {
        if (fetchError instanceof DOMException && fetchError.name === "AbortError") return;
        setLoadError("Network error preparing your voice date.");
        setLoadState("error");
      });

    return () => {
      controller.abort();
      if (toastTimeoutRef.current !== null) window.clearTimeout(toastTimeoutRef.current);
    };
  }, [partnerId]);

  // Auto-join Daily.co immediately after a live Mira handshake redirect (?autojoin=1).
  useEffect(() => {
    if (!shouldAutoJoin || loadState !== "ready" || !room || didAutoJoinRef.current) return;
    didAutoJoinRef.current = true;
    void daily.joinRoom({ roomUrl: room.room_url, token: room.token });
  }, [shouldAutoJoin, loadState, room, daily]);

  // 5-minute countdown starts when both daters are connected in the room.
  useEffect(() => {
    if (!daily.partnerOnline) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [daily.partnerOnline]);

  const prompts = useMemo(() => {
    const items: string[] = [];
    const partnerHinge = room?.partner.hinge_answers?.[0];
    if (partnerHinge) {
      items.push(`Ask ${room?.partner.name} about "${partnerHinge.question}" — they said "${partnerHinge.answer}".`);
    }
    return [...items, ...ICEBREAKERS];
  }, [room]);

  function showToast(message: string) {
    setToast(message);
    if (toastTimeoutRef.current !== null) window.clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = window.setTimeout(() => setToast(null), 2200);
  }

  function sendWave() {
    const id = ++heartIdRef.current;
    setHearts((current) => [...current, id]);
    showToast(`Wave sent to ${room?.partner.name ?? "your match"}`);
    window.setTimeout(() => {
      setHearts((current) => current.filter((item) => item !== id));
    }, 1700);
  }

  async function copyInviteHint() {
    try {
      await navigator.clipboard.writeText(window.location.origin + "/profile");
      setCopiedLink(true);
      showToast("Link copied — share so your match opens their profile");
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      showToast("Tell your match to tap Start voice date on /profile");
    }
  }

  async function handleJoin() {
    if (!room) return;
    setSecondsLeft(DATE_DURATION_SECONDS);
    await daily.joinRoom({ roomUrl: room.room_url, token: room.token });
  }

  async function handleEndDate() {
    await daily.leaveRoom();
    await fetch("/api/match/status", { method: "DELETE" }).catch(() => undefined);
    router.push("/profile");
  }

  if (loadState === "loading") {
    return <DateBootScreen />;
  }

  if (loadState === "unauth") {
    return (
      <main className="grid min-h-dvh place-items-center bg-blush px-5">
        <div className="w-full max-w-md rounded-[2.5rem] bg-paper p-7 text-center shadow-lift">
          <Logo href="/" className="justify-center" />
          <h1 className="mt-5 font-display text-3xl font-black tracking-[-0.03em] text-ink">
            Log in to join this date.
          </h1>
          <p className="mt-2.5 text-sm font-semibold text-ink/70">
            Your voice date room is private to you and your match.
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <Link href={`/login?next=/date/${encodeURIComponent(partnerId)}`} className="btn btn-ink btn-lg w-full">
              Log in
              <ArrowRightIcon size={18} />
            </Link>
            <Link href="/signup" className="btn btn-line w-full">
              Sign up
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (loadState === "unconfigured" || loadState === "error" || !room) {
    return (
      <main className="grid min-h-dvh place-items-center bg-cream px-5">
        <div className="w-full max-w-lg rounded-[2.5rem] bg-paper p-7 text-center shadow-candy sm:p-9">
          <Logo href="/" className="justify-center" />
          <h1 className="mt-5 font-display text-3xl font-black tracking-[-0.03em] text-ink">
            {loadState === "unconfigured" ? "Daily.co isn’t connected yet." : "Couldn’t open the date room."}
          </h1>
          <p className="mt-3 text-sm font-semibold leading-relaxed text-ink/70">
            {loadError ?? "Add DAILY_API_KEY in .env.local and Vercel environment variables, then refresh."}
          </p>
          {loadState === "unconfigured" && (
            <p className="mt-4 rounded-2xl bg-butter-soft px-4 py-3 text-xs font-bold text-ink">
              Grab a free API key at dashboard.daily.co (10,000 free mins/mo, no card required) and set DAILY_API_KEY.
            </p>
          )}
          <div className="mt-6">
            <Link href="/profile" className="btn btn-ink">
              <ArrowLeftIcon size={16} />
              Back to profile
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const inCall = daily.status === "joining" || daily.status === "waiting" || daily.status === "connected";
  const partner = room.partner;

  return (
    <main className="on-dark relative min-h-dvh overflow-hidden bg-teal-deep pb-36 text-cream sm:pb-32 lg:pb-28">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -right-28 -top-28 h-[26rem] w-[26rem] rounded-full bg-teal/40" />
        <div className="absolute -left-32 bottom-[-8rem] h-[24rem] w-[24rem] rounded-full bg-teal-mid/55" />
      </div>

      <header className="relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-5 py-5 sm:px-8">
        <Logo tone="light" href="/" />
        <div className="flex items-center gap-2">
          <span className="pill pill-ghost-light">
            <span
              className={`h-2 w-2 rounded-full ${
                daily.partnerOnline ? "animate-pulse-dot bg-mint" : "animate-pulse-dot bg-butter"
              }`}
            />
            {daily.partnerOnline ? "Live voice date" : inCall ? "Waiting in room" : "Ready to join"}
          </span>
          {daily.partnerOnline && (
            <span className="pill pill-ghost-light tabular-nums">
              <ClockIcon size={13} />
              {formatDuration(secondsLeft)}
            </span>
          )}
        </div>
      </header>

      {!inCall ? (
        <div className="relative z-10 mx-auto grid w-full max-w-5xl items-center gap-8 px-5 pt-4 sm:px-8 lg:grid-cols-[1fr_0.95fr]">
          <div>
            <h1 className="font-display text-[clamp(2.4rem,5.5vw,4.3rem)] font-black leading-[0.94] tracking-[-0.04em] text-cream">
              Voice date with <span className="text-butter">{partner.name}</span>.
            </h1>
            <p className="mt-4 max-w-[46ch] text-lg font-semibold leading-relaxed text-cream/80">
              {partner.summary
                ? `“${partner.summary}”`
                : "Mic only, camera off, and 5 minutes on the clock. Mira stays off the audio so it’s just you two."}
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button type="button" onClick={handleJoin} className="btn btn-cream btn-lg">
                <PhoneIcon size={19} />
                Join voice date
              </button>
              <Link href="/profile" className="btn btn-line-light btn-lg">
                <ArrowLeftIcon size={16} />
                Back to profile
              </Link>
            </div>
            {daily.error && (
              <p role="alert" className="mt-4 text-sm font-bold text-butter">
                {daily.error}
              </p>
            )}
          </div>

          <div className="rounded-[2.5rem] bg-paper p-6 text-ink shadow-lift sm:p-8">
            <div className="flex items-center gap-4">
              <Avatar kind="maya" size={76} className="ring-4 ring-mint" />
              <div>
                <h2 className="font-display text-2xl font-black leading-none text-ink">
                  {partner.name}
                  {partner.age ? `, ${partner.age}` : ""}
                </h2>
                <p className="mt-1.5 text-sm font-bold text-ink/60">
                  {[partner.city, partner.identity, partner.intent].filter(Boolean).join(" · ") || "Dash! match"}
                </p>
              </div>
            </div>

            {partner.interests.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-1.5">
                {partner.interests.map((tag, index) => (
                  <span
                    key={tag}
                    className={`rounded-full px-3 py-1 text-xs font-bold text-ink ${
                      ["bg-mint", "bg-butter-soft", "bg-lavender-soft"][index % 3]
                    }`}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            <p className="mt-5 rounded-[1.4rem] bg-cream px-4 py-3 text-xs font-semibold leading-relaxed text-ink/70">
              Powered by Daily.co WebRTC audio. Both you and {partner.name} enter the exact same private room when you
              tap Join voice date from your match cards.
            </p>
          </div>
        </div>
      ) : (
        <>
          <div className="relative z-10 mx-auto grid w-full max-w-6xl gap-4 px-5 pb-4 pt-1 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-6">
            {/* Partner stage tile */}
            <section
              aria-label={`${partner.name} on the voice date`}
              className="relative flex flex-col overflow-hidden rounded-[2.5rem] bg-mint p-5 text-ink shadow-lift sm:min-h-[28rem] sm:p-7"
            >
              <div className="relative z-10 flex items-center justify-between gap-3">
                <span className="pill bg-paper/85 text-ink">
                  <span className={`h-2 w-2 rounded-full ${daily.partnerOnline ? "bg-success" : "bg-tangerine"}`} />
                  {daily.partnerOnline ? `${partner.name} connected` : `Waiting for ${partner.name}…`}
                </span>
                {daily.partnerOnline && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink/70">
                    {daily.partnerMuted ? (
                      <>
                        <MicOffIcon size={14} />
                        Muted
                      </>
                    ) : (
                      <>
                        <SoundWave bars={4} className="text-berry" />
                        Mic on
                      </>
                    )}
                  </span>
                )}
              </div>

              <div className="relative z-10 mx-auto my-4 grid h-[11rem] w-[11rem] place-items-center sm:my-6 sm:h-[14.5rem] sm:w-[14.5rem]">
                {!daily.partnerOnline && (
                  <span className="ring-pulse absolute inset-0 rounded-full border-2 border-ink/25" />
                )}
                <Avatar kind="maya" size={168} className="relative shadow-candy ring-4 ring-paper/85" />
              </div>

              <div className="relative z-10 mt-auto max-w-[60%]">
                <h1 className="font-display text-[clamp(1.9rem,3.6vw,2.6rem)] font-black leading-[0.95] tracking-[-0.03em] text-ink">
                  {partner.name}
                  {partner.age ? `, ${partner.age}` : ""}
                </h1>
                {!daily.partnerOnline && (
                  <button type="button" onClick={copyInviteHint} className="btn btn-ink btn-sm mt-3">
                    {copiedLink ? <CheckIcon size={14} /> : <SparkleIcon size={14} />}
                    {copiedLink ? "Copied" : "Copy /profile link"}
                  </button>
                )}
              </div>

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

              {/* Your PiP tile */}
              <div className="absolute bottom-4 right-4 z-20 w-[7.75rem] rotate-[2deg] rounded-[1.5rem] bg-lavender-soft p-3 text-ink shadow-candy ring-4 ring-paper/75">
                <div className="flex items-center gap-2.5">
                  <div className="relative shrink-0">
                    <Avatar kind="you" size={44} className="ring-2 ring-paper" />
                    <span className="absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-full bg-paper ring-2 ring-paper">
                      {daily.muted ? <MicOffIcon size={11} /> : <MicIcon size={11} />}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-display text-[0.92rem] font-extrabold leading-none">{room.self_name}</p>
                    <p className="mt-1 text-[10px] font-bold text-ink/60">{daily.muted ? "Muted" : "Mic on"}</p>
                  </div>
                </div>
              </div>
            </section>

            {/* Icebreakers & status */}
            <div className="flex flex-col gap-4">
              <section className="rounded-[2.25rem] bg-butter p-5 text-ink shadow-candy sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="flex items-center gap-2 font-display text-[1.05rem] font-extrabold text-ink">
                    <span className="grid h-7 w-7 place-items-center rounded-full bg-paper text-berry">
                      <HeartIcon size={13} />
                    </span>
                    Mira’s icebreaker
                  </h2>
                  <span className="text-xs font-extrabold tabular-nums text-ink/60">
                    {(icebreakerIndex % prompts.length) + 1} / {prompts.length}
                  </span>
                </div>
                <p className="mt-4 font-display text-[clamp(1.25rem,3vw,1.65rem)] font-black leading-[1.15] tracking-[-0.02em] text-ink">
                  “{prompts[icebreakerIndex % prompts.length]}”
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs font-semibold text-ink/65">Tap whenever you want a fresh topic.</p>
                  <button
                    type="button"
                    onClick={() => setIcebreakerIndex((prev) => (prev + 1) % prompts.length)}
                    className="btn btn-ink btn-sm"
                  >
                    <RefreshIcon size={15} />
                    New prompt
                  </button>
                </div>
              </section>

              <section className="rounded-[2rem] bg-cream/10 p-5 text-cream ring-1 ring-cream/10">
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-cream/65">Room status</p>
                <p className="mt-2 font-display text-lg font-extrabold text-cream">
                  {daily.partnerOnline
                    ? `You and ${partner.name} are live on audio.`
                    : daily.status === "joining"
                      ? "Connecting your microphone…"
                      : `Waiting for ${partner.name} to open this date from /profile.`}
                </p>
                {daily.audioBlocked && (
                  <button
                    type="button"
                    onClick={() => void daily.unlockAudio()}
                    className="btn btn-cream btn-sm mt-3"
                  >
                    Tap to turn on sound
                  </button>
                )}
                {secondsLeft === 0 && daily.partnerOnline && (
                  <p className="mt-2 text-xs font-bold text-butter">
                    5 minutes are up — wrap up warmly whenever you’re ready!
                  </p>
                )}
              </section>
            </div>
          </div>

          {/* Floating dock */}
          <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4 pb-4 sm:pb-6">
            <div className="pointer-events-auto mx-auto flex w-fit max-w-full items-center gap-1.5 rounded-full bg-paper p-2 text-ink shadow-lift ring-1 ring-ink/5 sm:gap-2 sm:p-2.5">
              <button
                type="button"
                aria-pressed={daily.muted}
                onClick={daily.toggleMute}
                className="inline-flex min-h-11 items-center gap-2 rounded-full px-3.5 font-display text-sm font-bold text-ink transition-colors hover:bg-cream sm:px-4"
              >
                {daily.muted ? <MicOffIcon size={18} /> : <MicIcon size={18} />}
                {daily.muted ? "Unmute" : "Mute"}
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
              <button type="button" onClick={handleEndDate} className="btn btn-danger btn-sm min-h-11 px-4 sm:px-5">
                <PhoneOffIcon size={16} />
                End date
              </button>
            </div>
          </div>
        </>
      )}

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
