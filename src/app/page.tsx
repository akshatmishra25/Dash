import Link from "next/link";
import { Avatar } from "@/components/avatars";
import {
  ArrowDownIcon,
  ArrowRightIcon,
  CheckIcon,
  ClockIcon,
  HeartIcon,
  MessageIcon,
  PhoneIcon,
  SparkleIcon,
  UsersIcon,
  WaveIcon,
} from "@/components/icons";
import { HeaderAuthLink } from "@/components/header-auth";
import { HeroCollage } from "@/components/landing-collage";
import { Logo } from "@/components/logo";

const NAV_LINKS = [
  { href: "#how", label: "How it works" },
  { href: "#call", label: "The call" },
];

export default function HomePage() {
  return (
    <main className="overflow-hidden bg-cream">
      {/* ============ Hero ============ */}
      <section className="relative bg-blush">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-24 bottom-[-12rem] h-[26rem] w-[26rem] rounded-full bg-butter/55" />
          <div className="absolute -top-28 left-[38%] h-[22rem] w-[22rem] rounded-full bg-blush-soft/50" />
          <div className="confetti-field absolute left-[4%] top-[24%] hidden h-40 w-40 rounded-[2rem] opacity-50 lg:block" />
          <SparkleIcon
            size={38}
            className="animate-floaty absolute left-[46%] top-[9%] hidden text-paper/80 lg:block"
          />
          <HeartIcon
            size={30}
            className="animate-floaty absolute bottom-[8%] left-[3%] hidden rotate-[-18deg] text-berry/70 lg:block"
          />
        </div>

        <header className="relative z-30 mx-auto flex w-full max-w-[86rem] items-center justify-between gap-4 px-5 py-5 sm:px-8 lg:px-10">
          <Logo />
          <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="rounded-full px-4 py-2 font-display text-[0.95rem] font-bold text-ink/80 transition-colors hover:bg-paper/55 hover:text-ink"
              >
                {link.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2 sm:gap-3">
            <HeaderAuthLink />
            <Link href="/signup" className="btn btn-ink min-h-11 px-5 text-[0.95rem] sm:min-h-12 sm:px-6 sm:text-base">
              Start with a call
              <ArrowRightIcon size={18} />
            </Link>
          </div>
        </header>

        <div className="relative z-10 mx-auto grid w-full max-w-[86rem] items-center gap-12 px-5 pb-16 pt-6 sm:px-8 sm:pb-20 sm:pt-10 lg:grid-cols-[1.04fr_0.96fr] lg:gap-8 lg:px-10 lg:pb-24 lg:pt-12">
          <div className="animate-rise">
            <h1 className="font-display text-[clamp(3.05rem,6.2vw,5.25rem)] font-black leading-[0.9] tracking-[-0.04em] text-ink">
              Less swiping.
              <span className="block">
                More{" "}
                <span className="relative inline-block">
                  butterflies.
                  <svg
                    className="absolute -bottom-2 left-0 h-3.5 w-full text-berry sm:-bottom-2.5 sm:h-4"
                    viewBox="0 0 340 16"
                    preserveAspectRatio="none"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M4 11c40-9 78-9 112-3 38 7 64 6 104-2 38-8 74-7 116 3"
                      stroke="currentColor"
                      strokeWidth="7"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </span>
            </h1>

            <p className="mt-7 max-w-[48ch] text-lg font-semibold leading-[1.55] text-ink/85 sm:text-xl">
              Dash! skips the endless scroll. Mira, your voice wingwoman, calls you in the browser, gets to know you in
              five easy questions, then introduces you live to someone who fits.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-4">
              <Link href="/signup" className="btn btn-ink btn-lg">
                Start with a call
                <ArrowRightIcon size={20} />
              </Link>
              <a href="#how" className="text-link text-[1.02rem]">
                See how it works
                <ArrowDownIcon size={18} />
              </a>
            </div>

            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-[0.93rem] font-bold text-ink/80">
              {["No downloads", "Runs in your browser", "Captions always on"].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-ink text-cream">
                    <CheckIcon size={11} />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="animate-rise delay-1">
            <HeroCollage />
          </div>
        </div>
      </section>

      {/* ============ How it works ============ */}
      <section id="how" className="relative scroll-mt-4 px-5 py-20 sm:px-8 sm:py-24 lg:px-10 lg:py-28">
        <div className="mx-auto max-w-[86rem]">
          <div className="max-w-3xl">
            <h2 className="font-display text-[clamp(2.4rem,5vw,4.1rem)] font-black leading-[0.95] tracking-[-0.035em] text-ink">
              Three minutes from “hi” to “oh, hey.”
            </h2>
            <p className="mt-5 max-w-[56ch] text-lg font-semibold leading-relaxed text-ink/75">
              No profile essays. No swipe decks. Just a short call with Mira and a real person on the other end of the
              intro.
            </p>
          </div>

          <ol className="mt-12 grid gap-5 lg:grid-cols-3">
            {/* Step 1 */}
            <li className="animate-rise flex flex-col justify-between gap-8 overflow-hidden rounded-[2.25rem] bg-blush-soft p-6 shadow-soft sm:p-7">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="pill pill-soft">Step 1</span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink/65">
                    <ClockIcon size={15} />
                    About 1 minute
                  </span>
                </div>
                <h3 className="mt-5 font-display text-[1.75rem] font-extrabold leading-[1.02] tracking-[-0.025em] text-ink">
                  Tell us a little about you.
                </h3>
                <p className="mt-3 text-[0.98rem] font-semibold leading-relaxed text-ink/75">
                  Your name, who you’d like to meet, and three things you’re into. No essay questions.
                </p>
              </div>

              <div aria-hidden="true" className="relative pt-1">
                <div className="rotate-[-2deg] rounded-[1.6rem] bg-paper p-4 shadow-soft">
                  <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink/55">Mira will call you</p>
                  <div className="mt-1.5 flex items-center justify-between gap-3 rounded-2xl bg-cream px-3.5 py-2.5">
                    <span className="font-display text-lg font-extrabold text-ink">Alex</span>
                    <span className="h-5 w-[2px] animate-pulse rounded-full bg-berry" />
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {["Live music", "Film photography", "Long walks"].map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-lavender-soft px-2.5 py-1 text-[11px] font-bold text-ink"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
                <span className="absolute -right-1 -top-2 grid h-9 w-9 rotate-12 place-items-center rounded-xl bg-berry text-cream shadow-soft">
                  <HeartIcon size={15} />
                </span>
              </div>
            </li>

            {/* Step 2 */}
            <li className="animate-rise delay-1 flex flex-col justify-between gap-8 overflow-hidden rounded-[2.25rem] bg-butter p-6 shadow-soft sm:p-7">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="pill pill-soft">Step 2</span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink/65">
                    <PhoneIcon size={15} />
                    About 3 minutes
                  </span>
                </div>
                <h3 className="mt-5 font-display text-[1.75rem] font-extrabold leading-[1.02] tracking-[-0.025em] text-ink">
                  Mira calls you in the browser.
                </h3>
                <p className="mt-3 text-[0.98rem] font-semibold leading-relaxed text-ink/75">
                  Five easy questions about your kind of night, what lands as a compliment, and what you’re really
                  looking for.
                </p>
              </div>

              <div aria-hidden="true" className="relative pt-1">
                <div className="rotate-[1.5deg] rounded-[1.6rem] bg-paper p-4 shadow-soft">
                  <div className="flex items-center gap-3">
                    <Avatar kind="mira" size={52} className="ring-4 ring-butter" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-extrabold text-ink">Mira</span>
                        <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink/55">
                          Question 2 of 5
                        </span>
                      </div>
                      <p className="mt-0.5 font-display text-[0.98rem] font-bold leading-[1.2] text-ink">
                        Which compliment actually lands on you?
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl bg-teal-deep px-3.5 py-2.5 text-cream">
                    <span className="inline-flex items-center gap-2 text-xs font-bold">
                      <WaveIcon size={15} className="text-butter" />
                      Tap an answer or say it out loud
                    </span>
                    <span className="flex h-5 items-center gap-[3px] text-butter">
                      {[0, 1, 2, 3].map((i) => (
                        <span
                          key={i}
                          className="wave-bar"
                          style={{ height: "100%", animationDelay: `${i * 0.12}s` }}
                        />
                      ))}
                    </span>
                  </div>
                </div>
                <span className="absolute -left-1 -top-2 grid h-9 w-9 -rotate-12 place-items-center rounded-full bg-paper text-berry shadow-soft">
                  <SparkleIcon size={16} />
                </span>
              </div>
            </li>

            {/* Step 3 */}
            <li className="animate-rise delay-2 flex flex-col justify-between gap-8 overflow-hidden rounded-[2.25rem] bg-mint p-6 shadow-soft sm:p-7">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="pill pill-soft">Step 3</span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink/65">
                    <UsersIcon size={15} />
                    Right after
                  </span>
                </div>
                <h3 className="mt-5 font-display text-[1.75rem] font-extrabold leading-[1.02] tracking-[-0.025em] text-ink">
                  Meet live on the same call.
                </h3>
                <p className="mt-3 text-[0.98rem] font-semibold leading-relaxed text-ink/75">
                  Mira brings in someone who’s online and fits your answers, then hands over a great first prompt. You
                  talk. She keeps it easy.
                </p>
              </div>

              <div aria-hidden="true" className="relative pt-1">
                <div className="rotate-[-1.5deg] rounded-[1.6rem] bg-paper p-4 shadow-soft">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center">
                      <Avatar kind="you" size={42} className="ring-[3px] ring-paper" />
                      <Avatar kind="maya" size={42} className="-ml-2 ring-[3px] ring-paper" />
                      <span className="-ml-2 grid h-7 w-7 place-items-center rounded-full bg-berry text-cream ring-2 ring-paper">
                        <HeartIcon size={11} />
                      </span>
                    </div>
                    <div>
                      <p className="font-display text-sm font-extrabold leading-none text-ink">Alex + Maya</p>
                      <p className="mt-1 text-[11px] font-semibold text-ink/60">Both on the line with Mira</p>
                    </div>
                  </div>
                  <p className="mt-3 rounded-2xl bg-blush-soft px-3.5 py-2.5 font-display text-[0.95rem] font-bold leading-[1.25] text-ink">
                    “What’s a small thing that instantly makes your day better?”
                  </p>
                </div>
                <span className="absolute -right-1 -top-2 grid h-9 w-9 rotate-12 place-items-center rounded-xl bg-teal text-cream shadow-soft">
                  <UsersIcon size={16} />
                </span>
              </div>
            </li>
          </ol>
        </div>
      </section>

      {/* ============ The call preview ============ */}
      <section id="call" className="scroll-mt-4 px-5 pb-20 sm:px-8 sm:pb-24 lg:px-10 lg:pb-28">
        <div className="on-dark relative mx-auto max-w-[86rem] overflow-hidden rounded-[2.5rem] bg-teal-deep px-6 py-10 text-cream shadow-lift sm:rounded-[3rem] sm:px-10 sm:py-14 lg:grid lg:grid-cols-[1fr_1.02fr] lg:items-center lg:gap-16 lg:px-16 lg:py-16">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="absolute -right-24 -top-24 h-[24rem] w-[24rem] rounded-full bg-teal/45" />
            <div className="absolute -bottom-32 -left-24 h-[22rem] w-[22rem] rounded-full bg-teal-mid/60" />
            <SparkleIcon size={30} className="absolute left-[46%] top-10 text-butter/70" />
          </div>

          <div className="relative z-10">
            <h2 className="font-display text-[clamp(2.3rem,4.6vw,3.9rem)] font-black leading-[0.96] tracking-[-0.035em] text-cream">
              A phone call, minus the phone anxiety.
            </h2>
            <p className="mt-5 max-w-[48ch] text-lg font-semibold leading-relaxed text-cream/80">
              You don’t need a script, a clever opener, or even your camera on. Mira runs the show — and everything she
              says shows up on screen.
            </p>

            <ul className="mt-9 space-y-4">
              {[
                {
                  icon: <WaveIcon size={19} />,
                  title: "Five quick questions",
                  copy: "Mira asks one at a time. Say your answer out loud, or tap the one that sounds like you.",
                  tint: "bg-butter text-ink",
                },
                {
                  icon: <MessageIcon size={19} />,
                  title: "Captions as you go",
                  copy: "Everything Mira says appears on screen, so the call works with sound on or off.",
                  tint: "bg-blush text-ink",
                },
                {
                  icon: <UsersIcon size={19} />,
                  title: "Three on the line",
                  copy: "When the questions are done, Mira brings in someone online who fits — and gives you a first prompt.",
                  tint: "bg-mint text-ink",
                },
                {
                  icon: <ClockIcon size={19} />,
                  title: "You call the ending",
                  copy: "Wrap up whenever you’re ready. Your recap is waiting right after.",
                  tint: "bg-lavender text-ink",
                },
              ].map((item) => (
                <li key={item.title} className="flex items-start gap-4">
                  <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-[1rem] ${item.tint}`}>
                    {item.icon}
                  </span>
                  <div>
                    <h3 className="font-display text-[1.12rem] font-extrabold leading-tight text-cream">{item.title}</h3>
                    <p className="mt-1 max-w-[46ch] text-[0.96rem] font-medium leading-relaxed text-cream/72">
                      {item.copy}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Static preview of the live call UI */}
          <div className="relative z-10 mt-12 lg:mt-0" aria-hidden="true">
            <div className="absolute -inset-4 rounded-[2.8rem] bg-cream/6" />
            <div className="relative mx-auto max-w-[460px] rotate-[1.2deg] rounded-[2.2rem] bg-paper p-4 text-ink shadow-lift sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="relative">
                    <Avatar kind="mira" size={44} className="ring-4 ring-butter" />
                    <span className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-paper bg-success" />
                  </div>
                  <div>
                    <p className="font-display text-[1.02rem] font-extrabold leading-none">Mira</p>
                    <p className="mt-1 text-[11px] font-semibold text-ink/60">Wingwoman · on the line</p>
                  </div>
                </div>
                <span className="pill bg-cream text-ink tabular-nums">
                  <ClockIcon size={13} />
                  02:14
                </span>
              </div>

              <div className="mt-4 rounded-[1.6rem] bg-butter-soft p-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink/55">
                    Question 2 of 5
                  </span>
                  <SoundBars />
                </div>
                <p className="mt-2 font-display text-[1.35rem] font-extrabold leading-[1.12] tracking-[-0.02em]">
                  Which compliment actually lands on you?
                </p>
              </div>

              <div className="mt-3.5 space-y-2">
                <div className="flex items-center justify-between gap-3 rounded-[1.25rem] border-2 border-ink/10 bg-paper px-4 py-3 text-[0.95rem] font-bold">
                  You make me feel really safe
                  <span className="h-5 w-5 shrink-0 rounded-full border-2 border-ink/20" />
                </div>
                <div className="flex items-center justify-between gap-3 rounded-[1.25rem] bg-ink px-4 py-3 text-[0.95rem] font-bold text-cream">
                  You notice the little things
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-butter text-ink">
                    <CheckIcon size={11} />
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-[1.25rem] border-2 border-ink/10 bg-paper px-4 py-3 text-[0.95rem] font-bold">
                  I love how your brain works
                  <span className="h-5 w-5 shrink-0 rounded-full border-2 border-ink/20" />
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-3 rounded-[1.4rem] bg-teal-deep px-3 py-2.5 text-cream">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-cream/10">
                  <MessageIcon size={17} />
                </span>
                <span className="flex h-6 items-center gap-[3px] text-butter">
                  {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                    <span
                      key={i}
                      className="wave-bar"
                      style={{ height: `${[55, 90, 65, 100, 70, 85, 50][i]}%`, animationDelay: `${i * 0.09}s` }}
                    />
                  ))}
                </span>
                <span className="grid h-9 w-9 place-items-center rounded-full bg-cream/10">
                  <PhoneIcon size={16} />
                </span>
              </div>

              <p className="mt-3 text-center text-[11px] font-bold uppercase tracking-[0.12em] text-ink/50">
                Demo preview · taps stand in for voice
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ============ Closing CTA ============ */}
      <section className="px-5 pb-20 sm:px-8 sm:pb-24 lg:px-10 lg:pb-28">
        <div className="on-dark relative mx-auto max-w-[86rem] overflow-hidden rounded-[2.5rem] bg-berry px-6 py-12 text-cream shadow-lift sm:rounded-[3rem] sm:px-12 sm:py-16 lg:px-16">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="absolute -right-20 -top-24 h-[24rem] w-[24rem] rounded-full bg-berry-bright/45" />
            <div className="absolute -bottom-28 right-[26%] h-[18rem] w-[18rem] rounded-full bg-berry/50" />
            <SparkleIcon size={40} className="animate-floaty absolute right-[8%] top-[16%] text-butter" />
            <HeartIcon size={34} className="animate-floaty absolute bottom-[14%] left-[44%] rotate-[14deg] text-butter/80" />
          </div>

          <div className="relative z-10 grid items-center gap-10 lg:grid-cols-[1fr_auto]">
            <div>
              <h2 className="max-w-[18ch] font-display text-[clamp(2.5rem,5.6vw,4.6rem)] font-black leading-[0.93] tracking-[-0.035em] text-cream">
                Your next “how did you two meet?” starts with a call.
              </h2>
              <p className="mt-5 max-w-[44ch] text-lg font-semibold leading-relaxed text-cream/90">
                Sign-up takes about a minute. Mira takes it from there.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-4">
                <Link href="/signup" className="btn btn-cream btn-lg">
                  Start with a call
                  <ArrowRightIcon size={20} />
                </Link>
                <a href="#how" className="text-link text-link-light">
                  How it works
                </a>
              </div>
              <p className="mt-6 text-sm font-semibold text-cream/80">
                This is a UI prototype: Mira, Maya, and every match are simulated.
              </p>
            </div>

            <div aria-hidden="true" className="relative hidden h-[250px] w-[280px] lg:block">
              <div className="animate-floaty absolute left-3 top-4 w-[230px] rotate-[4deg] rounded-[2rem] bg-paper p-4 text-ink shadow-lift">
                <div className="flex items-center gap-2.5">
                  <Avatar kind="mira" size={46} className="ring-4 ring-butter" />
                  <div>
                    <p className="font-display text-[1.05rem] font-extrabold leading-none">Mira</p>
                    <p className="mt-1 text-[11px] font-semibold text-ink/60">Your wingwoman</p>
                  </div>
                </div>
                <p className="mt-3 rounded-2xl bg-blush-soft px-3.5 py-2.5 text-[0.92rem] font-bold leading-snug">
                  “I’ve got someone I think you’ll like. Ready?”
                </p>
              </div>
              <div className="absolute -bottom-1 right-0 flex items-center gap-2 rounded-full bg-butter px-3.5 py-2 text-ink shadow-lift">
                <Avatar kind="you" size={30} className="ring-2 ring-paper" />
                <Avatar kind="maya" size={30} className="-ml-3 ring-2 ring-paper" />
                <span className="ml-1 font-display text-[0.85rem] font-extrabold">Alex + Maya</span>
              </div>
              <span className="absolute right-3 top-0 grid h-11 w-11 rotate-12 place-items-center rounded-2xl bg-butter text-ink shadow-lift">
                <HeartIcon size={19} />
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ============ Footer ============ */}
      <footer className="border-t-2 border-dashed border-ink/10 px-5 py-9 sm:px-8 lg:px-10">
        <div className="mx-auto flex max-w-[86rem] flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Logo />
            <p className="mt-3 max-w-[42ch] text-sm font-semibold leading-relaxed text-ink/65">
              Speed blind dating with a voice wingwoman. UI prototype only — all people and calls are simulated.
            </p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-bold text-ink/75">
            <a href="#how" className="rounded-full px-1 py-1 transition-colors hover:text-ink">
              How it works
            </a>
            <a href="#call" className="rounded-full px-1 py-1 transition-colors hover:text-ink">
              The call
            </a>
            <Link href="/signup" className="text-link">
              Start a call
              <ArrowRightIcon size={16} />
            </Link>
          </nav>
        </div>
      </footer>
    </main>
  );
}

function SoundBars() {
  return (
    <span className="flex h-4 items-center gap-[3px] text-berry" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <span
          key={i}
          className="wave-bar"
          style={{ height: `${[60, 100, 70, 90, 55][i]}%`, animationDelay: `${i * 0.1}s` }}
        />
      ))}
    </span>
  );
}
