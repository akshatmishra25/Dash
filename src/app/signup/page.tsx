"use client";

import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Avatar } from "@/components/avatars";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  HeartIcon,
  MicIcon,
  PhoneIcon,
  RefreshIcon,
  ShieldHeartIcon,
  SoundWave,
  SparkleIcon,
} from "@/components/icons";
import { Logo } from "@/components/logo";
import {
  IDENTITY_OPTIONS,
  INTENT_OPTIONS,
  INTEREST_OPTIONS,
  SEEKING_OPTIONS,
  firstName,
  saveProfile,
  type Profile,
} from "@/lib/demo";

type Errors = Partial<
  Record<"name" | "age" | "phone_number" | "pin" | "identity" | "seeking" | "interests" | "intent" | "confirm" | "submit", string>
>;

const REQUIRED_INTERESTS = 3;

const STEP_COPY = [
  {
    title: "First, the basics.",
    subtitle: "So Mira knows who she’s introducing.",
  },
  {
    title: "What’s your kind of good time?",
    subtitle: "Pick three things you’re into and what you’re hoping to find.",
  },
  {
    title: "You’re almost on the list.",
    subtitle: "One last check, then Mira rings you right here in the browser.",
  },
];

const INITIAL_PROFILE: Profile = {
  phone_number: "",
  name: "",
  age: "",
  identity: "",
  seeking: "",
  interests: [],
  intent: "",
};

export default function SignupPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [profile, setProfile] = useState<Profile>(INITIAL_PROFILE);
  const [pin, setPin] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [accountExists, setAccountExists] = useState(false);
  const [agree18, setAgree18] = useState(false);
  const [agreeCall, setAgreeCall] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(step);

  useEffect(() => {
    if (previousStep.current !== step) {
      previousStep.current = step;
      headingRef.current?.focus({ preventScroll: true });
    }
  }, [step]);

  function clearError(key: keyof Errors) {
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  function setField<K extends keyof Profile>(key: K, value: Profile[K], errorKey?: keyof Errors) {
    setProfile((current) => ({ ...current, [key]: value }));
    if (errorKey) clearError(errorKey);
  }

  function toggleInterest(tag: string) {
    const selected = profile.interests.includes(tag);
    if (selected) {
      setField(
        "interests",
        profile.interests.filter((item) => item !== tag),
        "interests",
      );
    } else if (profile.interests.length < REQUIRED_INTERESTS) {
      setField("interests", [...profile.interests, tag], "interests");
    }
  }

  function validate(currentStep: number): Errors {
    const next: Errors = {};
    if (currentStep === 0) {
      if (!profile.name.trim()) next.name = "Tell Mira what to call you.";
      const numericAge = Number(profile.age);
      if (!profile.age.trim()) {
        next.age = "Add your age.";
      } else if (!/^\d{2,3}$/.test(profile.age.trim()) || Number.isNaN(numericAge)) {
        next.age = "Use numbers only.";
      } else if (numericAge < 18) {
        next.age = "You need to be 18 or older.";
      } else if (numericAge > 99) {
        next.age = "That doesn’t look right.";
      }
      if (!profile.identity) next.identity = "Pick the one that fits best.";
      if (!profile.seeking) next.seeking = "Let Mira know who you’d like to meet.";
      const digits = (profile.phone_number ?? "").replace(/\D/g, "");
      if (digits.length < 7 || digits.length > 15) {
        next.phone_number = "Add your phone number so your profile saves across calls.";
      }
      if (!/^\d{4}$/.test(pin)) {
        next.pin = "Pick a 4-digit passcode so you can log back in.";
      }
    }
    if (currentStep === 1) {
      if (profile.interests.length !== REQUIRED_INTERESTS) {
        const remaining = REQUIRED_INTERESTS - profile.interests.length;
        next.interests = `Pick ${remaining} more ${remaining === 1 ? "thing" : "things"} you’re into.`;
      }
      if (!profile.intent) next.intent = "Pick what you’re hoping for — you can change it later.";
    }
    if (currentStep === 2) {
      if (!agree18 || !agreeCall) {
        next.confirm = "Tick both boxes and Mira can give you a ring.";
      }
    }
    return next;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    const found = validate(step);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return;
    }
    setErrors({});
    setAccountExists(false);
    if (step < 2) {
      setStep((current) => current + 1);
      return;
    }

    setSubmitting(true);
    const phoneDigits = (profile.phone_number ?? "").replace(/\D/g, "");
    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone_number: phoneDigits,
          pin,
          name: profile.name.trim(),
          age: profile.age.trim(),
          identity: profile.identity,
          seeking: profile.seeking,
          interests: profile.interests,
          intent: profile.intent,
        }),
      });

      const data = (await response.json()) as {
        error?: string;
        code?: string;
        user_id?: string;
        phone_number?: number | null;
      };

      if (!response.ok) {
        setAccountExists(data.code === "account_exists");
        setErrors({ submit: data.error ?? "Couldn’t save your profile right now." });
        setSubmitting(false);
        return;
      }

      saveProfile({
        ...profile,
        user_id: data.user_id,
        phone_number: data.phone_number ? String(data.phone_number) : phoneDigits,
        name: profile.name.trim(),
        age: profile.age.trim(),
      });
      router.push("/call");
    } catch {
      setErrors({ submit: "Network error while creating your profile. Try again." });
      setSubmitting(false);
    }
  }

  function goBack() {
    if (submitting) return;
    setErrors({});
    setStep((current) => Math.max(0, current - 1));
  }

  const copy = STEP_COPY[step];
  const ageNumber = Number(profile.age);
  const ageIsValid = /^\d{2,3}$/.test(profile.age.trim()) && ageNumber >= 18 && ageNumber <= 99;
  const namePreview = profile.name.trim() ? firstName(profile.name) : "";

  return (
    <div className="relative min-h-dvh overflow-hidden bg-cream">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -right-24 -top-28 h-[30rem] w-[30rem] rounded-full bg-butter/70" />
        <div className="absolute -left-32 top-[38%] h-[24rem] w-[24rem] rounded-full bg-lavender-soft/80" />
        <div className="absolute bottom-[-10rem] right-[12%] h-[24rem] w-[24rem] rounded-full bg-blush-soft/70" />
        <SparkleIcon size={34} className="absolute left-[48%] top-24 hidden text-berry/50 lg:block" />
      </div>

      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-5 sm:px-8 sm:py-6">
        <Logo />
        <div className="flex items-center gap-2 sm:gap-3">
          <span className="pill pill-soft hidden sm:inline-flex">
            <PhoneIcon size={13} />
            Browser call · no downloads
          </span>
          <Link href="/login" className="btn btn-line btn-sm">
            Log in
          </Link>
        </div>
      </header>

      <main className="relative z-10 mx-auto grid w-full max-w-6xl gap-6 px-5 pb-16 pt-2 sm:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-start lg:gap-8">
        <section className="rounded-[2.25rem] bg-paper p-5 shadow-candy sm:rounded-[2.75rem] sm:p-9">
          <div className="flex items-center gap-4">
            <div
              className="flex flex-1 items-center gap-1.5"
              role="progressbar"
              aria-label="Sign-up progress"
              aria-valuemin={1}
              aria-valuemax={3}
              aria-valuenow={step + 1}
              aria-valuetext={`Step ${step + 1} of 3`}
            >
              {[0, 1, 2].map((i) => (
                <span key={i} className="h-2 flex-1 overflow-hidden rounded-full bg-ink/10">
                  <span
                    className={`block h-full rounded-full transition-[width] duration-500 ease-out ${
                      i <= step ? (i === step ? "w-full bg-berry" : "w-full bg-berry/55") : "w-0"
                    }`}
                  />
                </span>
              ))}
            </div>
            <span className="shrink-0 font-display text-sm font-extrabold text-ink/65" aria-hidden="true">
              {step + 1} / 3
            </span>
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-7">
            <div key={step} className="animate-rise">
              <h1
                ref={headingRef}
                tabIndex={-1}
                className="font-display text-[clamp(2.15rem,4.4vw,3rem)] font-black leading-[0.98] tracking-[-0.03em] text-ink outline-none"
              >
                {copy.title}
              </h1>
              <p className="mt-3 max-w-[46ch] text-[1.02rem] font-semibold leading-relaxed text-ink/70">
                {copy.subtitle}
              </p>

              {step === 0 && (
                <div className="mt-7 space-y-6">
                  <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
                    <div>
                      <label htmlFor="name" className="field-label">
                        What should Mira call you?
                      </label>
                      <input
                        id="name"
                        name="name"
                        type="text"
                        autoComplete="given-name"
                        placeholder="e.g. Alex"
                        maxLength={30}
                        value={profile.name}
                        onChange={(event) => setField("name", event.target.value, "name")}
                        aria-invalid={Boolean(errors.name)}
                        aria-describedby={errors.name ? "name-error" : undefined}
                        className="field-input"
                      />
                      {errors.name && (
                        <p id="name-error" role="alert" className="field-error">
                          {errors.name}
                        </p>
                      )}
                    </div>
                    <div>
                      <label htmlFor="age" className="field-label">
                        Age
                      </label>
                      <input
                        id="age"
                        name="age"
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        maxLength={3}
                        placeholder="29"
                        value={profile.age}
                        onChange={(event) => setField("age", event.target.value.replace(/\D/g, ""), "age")}
                        aria-invalid={Boolean(errors.age)}
                        aria-describedby={errors.age ? "age-error" : undefined}
                        className="field-input tabular-nums"
                      />
                      {errors.age && (
                        <p id="age-error" role="alert" className="field-error">
                          {errors.age}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-[1fr_10rem]">
                    <div>
                      <label htmlFor="phone_number" className="field-label">
                        Phone number
                      </label>
                      <input
                        id="phone_number"
                        name="phone_number"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        placeholder="e.g. 9876543210"
                        value={profile.phone_number ?? ""}
                        onChange={(event) => setField("phone_number", event.target.value, "phone_number")}
                        aria-invalid={Boolean(errors.phone_number)}
                        aria-describedby={errors.phone_number ? "phone-error" : undefined}
                        className="field-input tabular-nums"
                      />
                      {errors.phone_number && (
                        <p id="phone-error" role="alert" className="field-error">
                          {errors.phone_number}
                        </p>
                      )}
                    </div>
                    <div>
                      <label htmlFor="pin" className="field-label">
                        4-digit passcode
                      </label>
                      <input
                        id="pin"
                        name="pin"
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        autoComplete="new-password"
                        placeholder="••••"
                        value={pin}
                        onChange={(event) => {
                          setPin(event.target.value.replace(/\D/g, ""));
                          clearError("pin");
                        }}
                        aria-invalid={Boolean(errors.pin)}
                        aria-describedby={errors.pin ? "pin-error" : undefined}
                        className="field-input tabular-nums tracking-[0.25em]"
                      />
                      {errors.pin && (
                        <p id="pin-error" role="alert" className="field-error">
                          {errors.pin}
                        </p>
                      )}
                    </div>
                  </div>

                  <div role="radiogroup" aria-labelledby="identity-label" aria-describedby={errors.identity ? "identity-error" : undefined}>
                    <p id="identity-label" className="field-label">
                      I am…
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {IDENTITY_OPTIONS.map((option) => (
                        <label key={option} className="choice chip-choice flex">
                          <input
                            type="radio"
                            name="identity"
                            value={option}
                            className="choice-input"
                            checked={profile.identity === option}
                            onChange={() => setField("identity", option, "identity")}
                          />
                          <span className="choice-face">{option}</span>
                        </label>
                      ))}
                    </div>
                    {errors.identity && (
                      <p id="identity-error" role="alert" className="field-error">
                        {errors.identity}
                      </p>
                    )}
                  </div>

                  <div role="radiogroup" aria-labelledby="seeking-label" aria-describedby={errors.seeking ? "seeking-error" : undefined}>
                    <p id="seeking-label" className="field-label">
                      I’d like to meet…
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {SEEKING_OPTIONS.map((option) => (
                        <label key={option} className="choice chip-choice flex">
                          <input
                            type="radio"
                            name="seeking"
                            value={option}
                            className="choice-input"
                            checked={profile.seeking === option}
                            onChange={() => setField("seeking", option, "seeking")}
                          />
                          <span className="choice-face">{option}</span>
                        </label>
                      ))}
                    </div>
                    {errors.seeking && (
                      <p id="seeking-error" role="alert" className="field-error">
                        {errors.seeking}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {step === 1 && (
                <div className="mt-7 space-y-7">
                  <div role="group" aria-labelledby="interests-label" aria-describedby={errors.interests ? "interests-error" : undefined}>
                    <div className="flex items-baseline justify-between gap-3">
                      <p id="interests-label" className="field-label mb-0">
                        Pick 3 things you’re into
                      </p>
                      <span className="shrink-0 text-sm font-extrabold text-ink/60" aria-live="polite">
                        {profile.interests.length} of {REQUIRED_INTERESTS}
                      </span>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {INTEREST_OPTIONS.map((tag) => {
                        const checked = profile.interests.includes(tag);
                        const full = profile.interests.length >= REQUIRED_INTERESTS && !checked;
                        return (
                          <label key={tag} className="choice interest-choice">
                            <input
                              type="checkbox"
                              name="interests"
                              value={tag}
                              className="choice-input"
                              checked={checked}
                              disabled={full}
                              onChange={() => toggleInterest(tag)}
                            />
                            <span className="choice-face">
                              <span className="chip-check" aria-hidden="true">
                                <CheckIcon size={12} />
                              </span>
                              {tag}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                    {errors.interests && (
                      <p id="interests-error" role="alert" className="field-error">
                        {errors.interests}
                      </p>
                    )}
                  </div>

                  <div role="radiogroup" aria-labelledby="intent-label" aria-describedby={errors.intent ? "intent-error" : undefined}>
                    <p id="intent-label" className="field-label">
                      What are you hoping for?
                    </p>
                    <div className="mt-3 grid gap-2.5">
                      {INTENT_OPTIONS.map((option) => (
                        <label key={option.label} className="choice intent-choice">
                          <input
                            type="radio"
                            name="intent"
                            value={option.label}
                            className="choice-input"
                            checked={profile.intent === option.label}
                            onChange={() => setField("intent", option.label, "intent")}
                          />
                          <span className="choice-face">
                            <span className="intent-dot" aria-hidden="true" />
                            <span>
                              <span className="block font-display text-[1.02rem] font-extrabold leading-tight">
                                {option.label}
                              </span>
                              <span className="mt-1 block text-[0.86rem] font-semibold leading-snug text-ink/65">
                                {option.description}
                              </span>
                            </span>
                          </span>
                        </label>
                      ))}
                    </div>
                    {errors.intent && (
                      <p id="intent-error" role="alert" className="field-error">
                        {errors.intent}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="mt-7 space-y-5">
                  <div className="flex items-start gap-3 rounded-[1.6rem] bg-butter-soft p-4">
                    <Avatar kind="mira" size={46} className="ring-4 ring-paper" />
                    <p className="pt-1 font-display text-[1.05rem] font-bold leading-snug text-ink">
                      {namePreview ? `Two quick things before I ring you, ${namePreview}.` : "Two quick things before I ring you."}
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    <label className="choice check-row">
                      <input
                        type="checkbox"
                        className="choice-input"
                        checked={agree18}
                        onChange={(event) => {
                          setAgree18(event.target.checked);
                          clearError("confirm");
                        }}
                      />
                      <span className="choice-face">
                        <span className="check-box" aria-hidden="true">
                          <CheckIcon size={13} />
                        </span>
                        <span>I’m 18 or older.</span>
                      </span>
                    </label>
                    <label className="choice check-row">
                      <input
                        type="checkbox"
                        className="choice-input"
                        checked={agreeCall}
                        onChange={(event) => {
                          setAgreeCall(event.target.checked);
                          clearError("confirm");
                        }}
                      />
                      <span className="choice-face">
                        <span className="check-box" aria-hidden="true">
                          <CheckIcon size={13} />
                        </span>
                        <span>
                          Call me in this browser. I know this is a UI prototype — Mira is simulated and taps stand in for
                          voice.
                        </span>
                      </span>
                    </label>
                  </div>
                  {errors.confirm && (
                    <p role="alert" className="field-error">
                      <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-danger text-[10px] font-black leading-none text-white">
                        !
                      </span>
                      {errors.confirm}
                    </p>
                  )}

                  {errors.submit && (
                    <div role="alert" className="rounded-[1.35rem] bg-blush-soft px-4 py-3 text-sm font-bold text-danger">
                      <p>{errors.submit}</p>
                      {accountExists && (
                        <p className="mt-2">
                          <Link href="/login?next=/call" className="text-link text-ink">
                            Log in to your existing profile
                            <ArrowRightIcon size={15} />
                          </Link>
                        </p>
                      )}
                    </div>
                  )}

                  <div className="flex items-start gap-3 rounded-[1.5rem] bg-cream px-4 py-3.5">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-mint text-ink">
                      <MicIcon size={17} />
                    </span>
                    <p className="text-[0.92rem] font-semibold leading-relaxed text-ink/75">
                      <span className="font-extrabold text-ink">Sound on, camera off.</span> In the real thing, all you
                      need is your voice. In this demo there’s no audio — you’ll tap your answers and read Mira’s lines
                      as captions.
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-3 rounded-[1.4rem] border-2 border-dashed border-ink/12 px-4 py-3 text-sm font-bold text-ink/70">
                    <span className="inline-flex items-center gap-2">
                      <SparkleIcon size={15} className="text-berry" />
                      {profile.name.trim() || "You"}
                      {ageIsValid ? `, ${profile.age}` : ""}
                    </span>
                    <span className="text-xs font-bold text-ink/45">Ready when you are</span>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-8 flex flex-col-reverse gap-3 border-t-2 border-dashed border-ink/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
              {step > 0 ? (
                <button type="button" onClick={goBack} disabled={submitting} className="btn btn-line">
                  <ArrowLeftIcon size={18} />
                  Back
                </button>
              ) : (
                <p className="hidden text-sm font-semibold text-ink/55 sm:block">
                  Takes about a minute. No downloads.
                </p>
              )}
              <button
                type="submit"
                disabled={submitting}
                aria-busy={submitting}
                className="btn btn-ink btn-lg w-full sm:w-auto sm:min-w-[13rem]"
              >
                {step === 2 ? (submitting ? "Saving your spot…" : "Put me on Mira’s list") : "Next"}
                {submitting ? (
                  <RefreshIcon size={18} className="animate-spin" />
                ) : step === 2 ? (
                  <PhoneIcon size={18} />
                ) : (
                  <ArrowRightIcon size={18} />
                )}
              </button>
            </div>
          </form>
        </section>

        <aside className="lg:sticky lg:top-6" aria-label="Your call pass">
          <CallPass profile={profile} ageIsValid={ageIsValid} />
          <p className="mt-4 flex items-start justify-center gap-2 px-3 text-center text-xs font-semibold leading-relaxed text-ink/60 lg:text-left">
            <ShieldHeartIcon size={16} className="mt-0.5 shrink-0 text-teal" />
            No downloads, no camera. Mira calls right here in the browser, and you can leave whenever you like.
          </p>
        </aside>
      </main>
    </div>
  );
}

function CallPass({ profile, ageIsValid }: { profile: Profile; ageIsValid: boolean }) {
  const name = profile.name.trim();
  const greeting = name
    ? `Hi ${firstName(profile.name)} — I’ll ring you right here in the browser. Five easy ones, then I’ll introduce you.`
    : "I’ll ring you right here in the browser. Five easy ones, then I’ll introduce you.";

  return (
    <div
      className="on-dark relative overflow-hidden rounded-[2.25rem] bg-teal-deep p-6 text-cream shadow-lift sm:rounded-[2.75rem] sm:p-7"
      style={{ "--notch-color": "var(--color-cream)" } as CSSProperties}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-teal/50" />
        <div className="absolute -bottom-24 -left-16 h-52 w-52 rounded-full bg-teal-mid/60" />
        <SparkleIcon size={22} className="absolute right-6 bottom-[11.2rem] text-butter/75" />
      </div>

      <div className="relative z-10">
        <div className="flex items-center justify-between gap-3">
          <span className="pill pill-ghost-light">
            <PhoneIcon size={13} />
            Your call pass
          </span>
          <SoundWave bars={5} className="text-butter" />
        </div>

        <div className="mt-6 flex items-center gap-4">
          <div className="relative grid h-[5.5rem] w-[5.5rem] shrink-0 place-items-center">
            <span className="ring-pulse absolute inset-0 rounded-full border-2 border-cream/25" />
            <Avatar kind="mira" size={84} className="ring-4 ring-cream/15" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-[1.85rem] font-black leading-none tracking-[-0.02em]">Mira</p>
            <p className="mt-1 text-sm font-semibold text-cream/70">Your Dash! wingwoman</p>
          </div>
        </div>

        <p className="mt-5 rounded-[1.5rem] bg-cream/10 px-4 py-3.5 font-display text-[1.02rem] font-bold leading-[1.35] text-cream">
          “{greeting}”
        </p>

        <div className="ticket-notch relative my-6 border-t-2 border-dashed border-cream/20" aria-hidden="true" />

        <dl className="grid grid-cols-2 gap-x-4 gap-y-4 text-sm">
          <div>
            <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-cream/55">On the line</dt>
            <dd className="mt-1 font-display text-[1rem] font-extrabold text-cream">
              {name || "You"}
              {ageIsValid ? `, ${profile.age}` : ""}
            </dd>
            {profile.phone_number?.trim() && (
              <dd className="mt-0.5 text-xs font-semibold tabular-nums text-cream/70">
                {profile.phone_number.replace(/\D/g, "")}
              </dd>
            )}
          </div>
          <div>
            <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-cream/55">Calling</dt>
            <dd className="mt-1 font-display text-[1rem] font-extrabold text-cream">This browser</dd>
          </div>
          <div>
            <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-cream/55">Time</dt>
            <dd className="mt-1 font-display text-[1rem] font-extrabold text-cream">About 3 minutes</dd>
          </div>
          <div>
            <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-cream/55">Then</dt>
            <dd className="mt-1 font-display text-[1rem] font-extrabold text-cream">A live intro</dd>
          </div>
        </dl>

        <div className="mt-6 rounded-[1.75rem] bg-paper p-4 text-ink">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink/55">Your vibe so far</p>
            {profile.intent ? (
              <span className="pill bg-butter px-2.5 py-1 text-[10px]">
                <HeartIcon size={11} />
                {profile.intent}
              </span>
            ) : (
              <span className="text-[11px] font-bold text-ink/40">filling in…</span>
            )}
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {profile.interests.length > 0 ? (
              profile.interests.map((tag, index) => (
                <span
                  key={tag}
                  className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                    ["bg-blush-soft", "bg-mint", "bg-lavender-soft"][index % 3]
                  }`}
                >
                  {tag}
                </span>
              ))
            ) : (
              <span className="rounded-full border-2 border-dashed border-ink/15 px-3 py-1.5 text-xs font-bold text-ink/45">
                Your three things will land here
              </span>
            )}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-ink/65">
            {profile.identity && <span>I am: {profile.identity}</span>}
            {profile.seeking && <span>Here to meet: {profile.seeking}</span>}
            {!profile.identity && !profile.seeking && <span>Name, age, and who you’d like to meet.</span>}
          </div>
        </div>
      </div>
    </div>
  );
}
