import type { CSSProperties } from "react";
import { Avatar } from "@/components/avatars";
import {
  CheckIcon,
  HeartIcon,
  PhoneIcon,
  PhoneOffIcon,
  SoundWave,
  SparkleIcon,
  StarIcon,
} from "@/components/icons";

export function HeroCollage() {
  return (
    <div className="relative mx-auto aspect-[1/1.03] w-full max-w-[600px]" aria-hidden="true">
      {/* soft pastel backdrop blobs */}
      <div className="absolute right-[-5%] top-[1%] h-[52%] w-[62%] rounded-full bg-butter" />
      <div className="absolute bottom-[1%] left-[2%] h-[48%] w-[56%] rounded-full bg-lavender" />
      <div className="absolute left-[34%] top-[36%] h-[38%] w-[42%] rounded-full bg-mint" />
      <div className="confetti-field absolute right-[4%] top-[6%] h-[22%] w-[26%] rounded-[2rem] opacity-60" />

      {/* squiggle doodle */}
      <svg
        className="absolute -left-2 top-[46%] h-16 w-16 text-ink/35"
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M8 40c8-18 16-18 24 0s16 18 24 0"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      </svg>

      {/* Call card */}
      <div
        className="animate-floaty absolute left-0 top-[2%] z-20 w-[45%] -rotate-[6deg] rounded-[2rem] bg-teal-deep p-4 text-cream shadow-lift sm:rounded-[2.4rem] sm:p-5"
        style={{ "--tilt": "-6deg", animationDuration: "6.8s" } as CSSProperties}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-cream/75 sm:text-[11px]">
            <span className="grid h-5 w-5 -rotate-6 place-items-center rounded-[7px] bg-berry">
              <HeartIcon size={10} />
            </span>
            Dash! call
          </span>
          <SoundWave bars={4} className="text-butter" />
        </div>

        <div className="relative mx-auto my-3 grid h-[5.2rem] w-[5.2rem] place-items-center sm:my-4 sm:h-[6.6rem] sm:w-[6.6rem]">
          <span className="ring-pulse absolute inset-0 rounded-full border-2 border-cream/35" />
          <span
            className="ring-pulse absolute inset-0 rounded-full border-2 border-cream/25"
            style={{ animationDelay: "0.8s" }}
          />
          <Avatar kind="mira" size={92} className="relative shadow-deep ring-4 ring-cream/15" />
        </div>

        <p className="text-center font-display text-[1.15rem] font-extrabold leading-none sm:text-[1.4rem]">Mira</p>
        <p className="mt-1 text-center text-[11px] font-semibold text-cream/75 sm:text-xs">Your wingwoman</p>

        <div className="mt-4 flex items-center justify-center gap-3 sm:mt-5 sm:gap-4">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-cream/12 text-cream/80 sm:h-11 sm:w-11">
            <PhoneOffIcon size={18} />
          </span>
          <span className="relative grid h-12 w-12 place-items-center rounded-full bg-butter text-ink shadow-soft sm:h-14 sm:w-14">
            <span className="ring-pulse absolute inset-0 rounded-full border-2 border-butter" />
            <PhoneIcon size={20} />
          </span>
        </div>
        <p className="mt-2.5 text-center text-[10px] font-bold uppercase tracking-[0.14em] text-cream/65 sm:text-[11px]">
          Calling you now
        </p>
      </div>

      {/* Question card */}
      <div
        className="animate-floaty absolute right-0 top-[7%] z-10 w-[53%] rotate-[3deg] rounded-[2rem] bg-butter p-3.5 text-ink shadow-lift sm:rounded-[2.4rem] sm:p-5"
        style={{ "--tilt": "3deg", animationDuration: "7.6s", animationDelay: "0.7s" } as CSSProperties}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="pill bg-paper/85 px-2.5 py-1 text-[10px] sm:px-3 sm:text-[11px]">Question 2 of 5</span>
          <SparkleIcon size={16} className="text-berry" />
        </div>
        <p className="mt-2.5 font-display text-[0.95rem] font-extrabold leading-[1.16] tracking-[-0.015em] sm:mt-3 sm:text-[1.2rem]">
          What&apos;s your perfect low-key evening?
        </p>
        <div className="mt-3 space-y-1.5 sm:mt-4 sm:space-y-2">
          <div className="flex items-center justify-between gap-2 rounded-[0.95rem] bg-ink px-2.5 py-2 text-[10px] font-bold text-cream sm:rounded-2xl sm:px-3 sm:py-2.5 sm:text-[12.5px]">
            <span>Blanket + a bad movie</span>
            <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-butter text-ink sm:h-5 sm:w-5">
              <CheckIcon size={11} />
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 rounded-[0.95rem] bg-paper/80 px-2.5 py-2 text-[10px] font-bold sm:rounded-2xl sm:px-3 sm:py-2.5 sm:text-[12.5px]">
            <span>Cooking something ambitious</span>
            <span className="h-4 w-4 shrink-0 rounded-full border-2 border-ink/20 sm:h-5 sm:w-5" />
          </div>
          <div className="flex items-center justify-between gap-2 rounded-[0.95rem] bg-paper/80 px-2.5 py-2 text-[10px] font-bold sm:rounded-2xl sm:px-3 sm:py-2.5 sm:text-[12.5px]">
            <span>Dancing until our feet hurt</span>
            <span className="h-4 w-4 shrink-0 rounded-full border-2 border-ink/20 sm:h-5 sm:w-5" />
          </div>
        </div>
        <div className="mt-3 flex items-center gap-2 text-ink/75 sm:mt-4">
          <SoundWave bars={4} className="text-berry" />
          <span className="text-[10px] font-bold sm:text-[11px]">Mira&apos;s listening</span>
        </div>
      </div>

      {/* Connected card */}
      <div
        className="animate-floaty absolute bottom-[1%] right-[3%] z-30 w-[60%] -rotate-[2deg] rounded-[2rem] bg-paper p-4 text-ink shadow-lift sm:rounded-[2.4rem] sm:p-5"
        style={{ "--tilt": "-2deg", animationDuration: "8s", animationDelay: "0.3s" } as CSSProperties}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="pill bg-mint px-2.5 py-1 text-[10px] sm:px-3 sm:text-[11px]">
            <span className="h-2 w-2 rounded-full bg-success" />
            Both on the line
          </span>
          <HeartIcon size={15} className="text-berry" />
        </div>

        <div className="mt-3 flex items-center gap-2.5 sm:mt-4">
          <div className="flex items-center">
            <Avatar kind="you" size={46} className="ring-[3px] ring-paper" />
            <Avatar kind="maya" size={46} className="-ml-2.5 ring-[3px] ring-paper" />
            <span className="z-10 -ml-2 grid h-6 w-6 place-items-center rounded-full bg-berry text-cream ring-2 ring-paper sm:h-7 sm:w-7">
              <HeartIcon size={11} />
            </span>
          </div>
          <div className="min-w-0">
            <p className="font-display text-[1rem] font-extrabold leading-none sm:text-[1.25rem]">Alex + Maya</p>
            <p className="mt-1 truncate text-[10px] font-semibold text-ink-soft sm:text-[11px]">
              Mira&apos;s intro · 3 on the call
            </p>
          </div>
        </div>

        <div className="mt-3 rounded-[1.35rem] bg-blush-soft px-3 py-2.5 sm:mt-4 sm:rounded-3xl sm:px-4 sm:py-3">
          <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-ink/60 sm:text-[10px]">Mira&apos;s icebreaker</p>
          <p className="mt-1 font-display text-[0.86rem] font-bold leading-[1.25] sm:text-[1.02rem]">
            &ldquo;What&apos;s a small thing that instantly makes your day better?&rdquo;
          </p>
        </div>
      </div>

      {/* Sticker badges */}
      <span className="absolute left-[40%] top-[0%] z-40 grid h-10 w-10 rotate-[10deg] place-items-center rounded-[14px] bg-berry text-cream shadow-candy sm:h-12 sm:w-12 sm:rounded-2xl">
        <HeartIcon size={18} />
      </span>
      <span className="absolute bottom-[13%] left-[1%] z-40 grid h-10 w-10 -rotate-12 place-items-center rounded-full bg-paper text-berry shadow-candy sm:h-12 sm:w-12">
        <SparkleIcon size={20} />
      </span>
      <span className="absolute right-[-1%] top-[57%] z-40 hidden rotate-6 items-center gap-1.5 rounded-full bg-paper px-3 py-1.5 font-display text-[11px] font-bold text-ink shadow-candy sm:inline-flex">
        <StarIcon size={12} className="text-tangerine" />
        Mira&apos;s pick
      </span>
    </div>
  );
}
