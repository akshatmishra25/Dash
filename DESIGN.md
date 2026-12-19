---
name: Dash!
description: Speed blind dating with a voice wingwoman, styled as a candy-pastel set-up club.
colors:
  cream: "#fff8ec"
  paper: "#fffcf5"
  ink: "#2b162d"
  ink-soft: "#5f4a63"
  line: "#e9dcc9"
  blush: "#f6b6cf"
  blush-soft: "#fbdbe7"
  blush-deep: "#e27fa4"
  berry: "#b8325b"
  berry-bright: "#ef5f8b"
  butter: "#ffe7a1"
  butter-soft: "#fff3cf"
  tangerine: "#ffb26b"
  peach: "#ffd8bd"
  mint: "#bfe5d2"
  mint-bright: "#7fd0b0"
  teal: "#1d7c6e"
  teal-mid: "#166257"
  teal-deep: "#0e4a44"
  teal-ink: "#092f2c"
  lavender: "#c9bbf4"
  lavender-soft: "#e6dffb"
  lavender-deep: "#6e57c9"
  sky: "#bfe0f2"
  success: "#1f7a5a"
  danger: "#b32646"
  coral: "#ff8c7a"
typography:
  display:
    fontFamily: "Gabarito, Trebuchet MS, ui-rounded, sans-serif"
    fontSize: "clamp(2.9rem, 6.4vw, 5.25rem)"
    fontWeight: 900
    lineHeight: 0.9
    letterSpacing: "-0.04em"
  headline:
    fontFamily: "Gabarito, Trebuchet MS, ui-rounded, sans-serif"
    fontSize: "clamp(1.8rem, 3.8vw, 2.8rem)"
    fontWeight: 900
    lineHeight: 0.98
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Gabarito, Trebuchet MS, ui-rounded, sans-serif"
    fontSize: "1.3rem"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Nunito Sans, Segoe UI, ui-rounded, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.55
    letterSpacing: "0em"
  label:
    fontFamily: "Gabarito, Trebuchet MS, ui-rounded, sans-serif"
    fontSize: "0.8rem"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "0.01em"
rounded:
  card: "2.25rem"
  card-lg: "2.75rem"
  input: "1.15rem"
  choice: "1.5rem"
  pill: "999px"
spacing:
  control-gap: "0.5rem"
  card-pad-sm: "1.25rem"
  card-pad-lg: "2rem"
  section-gap: "1.5rem"
components:
  button-ink:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.cream}"
    rounded: "{rounded.pill}"
    padding: "0.72rem 1.5rem"
    height: "3rem"
  button-cream:
    backgroundColor: "{colors.cream}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "0.72rem 1.5rem"
    height: "3rem"
  button-berry:
    backgroundColor: "{colors.berry}"
    textColor: "{colors.paper}"
    rounded: "{rounded.pill}"
    padding: "0.72rem 1.5rem"
    height: "3rem"
  button-danger:
    backgroundColor: "#c13b5a"
    textColor: "{colors.paper}"
    rounded: "{rounded.pill}"
    padding: "0.45rem 1rem"
    height: "2.75rem"
  pill-soft:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "0.42rem 0.85rem"
  pill-ink:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.cream}"
    rounded: "{rounded.pill}"
    padding: "0.42rem 0.85rem"
---

# Design System: Dash!

## Overview
**Creative North Star: "The Pastel Set-Up Club"**

Dash! replaces dark swipe-deck dating clichés and sterile video-conference grids with a warm, tactile, sticker-decorated club run by Mira, your voice wingwoman. Outside the call, candy-pastel grounds (blush, butter, mint, lavender on cream) lower the stakes and invite curiosity; once the call begins, deep teal takes over so conversation feels calm, steady, and focused.

Every card reads like a physical keepsake — thick rounded corners, soft plum-tinted shadows, crisp paper surfaces, and occasional tilted sticker badges or ticket notches. Voice is always paired with readable on-screen text and captions so nothing depends on audio alone.

**Key Characteristics:**
- Warm cream paper base paired with candy-pastel step cards and deep teal in-call rooms.
- Chunky rounded display type (Gabarito) over friendly sans-serif body copy (Nunito Sans).
- Pill-shaped buttons, chips, and status tags with clear tactile press states.
- Soft plum- and pine-tinted ambient shadows instead of harsh outlines or flat gray drop shadows.
- Playful hand-drawn heart, sparkle, squiggle, and soundwave motifs used sparingly for warmth.

## Colors
A warm, playful pastel palette grounded by deep plum ink and calm deep-teal call rooms.

### Primary
- **Berry Heart** (`#b8325b`): Primary brand accent, active progress fills, hearts, input focus borders, and closing call-to-action panel.
- **Plum Ink** (`#2b162d`): Primary text color, primary CTA button fill, and selected chip/answer card fill on light surfaces.
- **Deep Call Teal** (`#0e4a44`): Owns every in-call surface (ringing card, live Q&A room, connected three-way stage, recap hero card, and sign-up call pass).

### Secondary
- **Blush Backdrop** (`#f6b6cf`) & **Blush Soft** (`#fbdbe7`): Hero landing background, incoming call stage ground, and Step 1 card surface.
- **Butter Warm** (`#ffe7a1`) & **Butter Soft** (`#fff3cf`): Question cards, icebreaker prompt surface, active check dots, text selection highlight, dark-surface focus ring, and Step 2 card surface.
- **Mint Match** (`#bfe5d2`): Match reveal banner, connected dater stage tile, online indicators, and Step 3 card surface.
- **Lavender Soft** (`#e6dffb`) & **Lavender** (`#c9bbf4`): Ambient backdrop blobs, picture-in-picture self tile, and shared-reason card variant.

### Neutral
- **Warm Cream** (`#fff8ec`): Global page canvas, text on dark surfaces, and secondary pill backgrounds.
- **Paper Card** (`#fffcf5`): Primary card surface for forms, questions, recap receipts, and floating call dock.
- **Ink Soft** (`#5f4a63`): Muted secondary copy on light surfaces.
- **Line Sand** (`#e9dcc9`): Warm neutral divider tone.

### Named Rules
**The Two-Temperature Rule.** Candy pastels welcome users on landing, sign-up, and recap sections; deep teal (`#0e4a44` / `#166257`) always owns active call and match-host surfaces so nerves settle.

**The Tinted-Ink Contrast Rule.** Never drop neutral gray on colored surfaces. On light/pastel surfaces, tint secondary text from plum ink (`#2b162d` at `>=55%–80%`); on deep teal, tint secondary labels from cream (`#fff8ec` at `>=65%`) so contrast stays accessible.

## Typography
**Display / Body Fonts:** Gabarito (`--font-gabarito`, fallback `"Trebuchet MS", ui-rounded, sans-serif`) for expressive, rounded headlines, buttons, and pills; Nunito Sans (`--font-nunito`, fallback `"Segoe UI", ui-rounded, sans-serif`) for warm, readable body copy, form labels, and descriptions.

### Hierarchy
- **Display** (900, `clamp(2.7rem, 7vw, 5.4rem)`, line-height `0.88–0.92`, tracking `-0.04em`): Hero headlines on landing, ringing screen, and recap banner.
- **Headline** (900, `clamp(1.8rem, 3.8vw, 2.8rem)`, line-height `0.98–1.03`, tracking `-0.03em`): Section headers, sign-up step titles, and live call questions.
- **Title** (800, `1.05rem–1.75rem`, line-height `1.05–1.2`, tracking `-0.02em`): Card titles, participant names, and icebreaker prompts.
- **Body** (600, `0.95rem–1.02rem`, line-height `1.5–1.55`, measure `44–56ch`): Conversational guidance, Mira's captions, and card descriptions.
- **Label / Pill** (700, `0.75rem–0.85rem`, line-height `1.15`): Status pills, metadata tags, and numeric timers using `tabular-nums`.

### Named Rules
**The Honest Caption Rule.** Spoken voice is never the sole channel; every Mira line, question, and status cue renders in full on screen with live-region updates (`aria-live="polite"`).

## Layout
A centered responsive container (`max-w-6xl` for app screens, `max-w-[86rem]` for landing) with generous breathing room (`px-5 sm:px-8 lg:px-10`). Multi-column splits collapse cleanly to single-column stacks on narrow screens:
- **Landing:** Asymmetric 2-column hero (`1.04fr / 0.96fr` on `lg`) above a 3-column "How it works" row, a 2-column deep-teal call preview panel, and a berry closing CTA.
- **Sign-up:** 2-column layout (`1.1fr / 0.9fr` on `lg`) pairing the 3-step form card with a sticky live-updating Call Pass ticket.
- **Webcall:**
  - *Ringing:* Centered call card opposite large headline on blush ground.
  - *Q&A / Matching:* Sticky Mira caption panel (`0.86fr`) paired with interactive question/matching card (`1.14fr`).
  - *Connected 3-way:* Maya's mint stage tile (`1.05fr`) with floating self PiP, beside Mira's host card, butter icebreaker card, and match-reason strip (`0.95fr`), anchored by a fixed floating pill control dock (`pb-36` on mobile so scrolled cards clear the dock).
- **Recap:** Full-width deep-teal hero keepsake card, 3-column shared-reason cards, 2-column receipts + opener/date-idea grid, and dashed closing action strip.

## Elevation & Depth
Cards float over flat pastel blobs using soft, offset, hue-tinted shadows rather than heavy outlines or flat gray halos.

**Shadow Vocabulary:**
- `--shadow-soft` (`0 12px 28px -16px rgba(61, 22, 55, 0.3)`): Small stickers, resting step cards, and secondary badges.
- `--shadow-candy` (`0 24px 46px -24px rgba(61, 22, 55, 0.38)`): Primary paper cards (sign-up form, question card, icebreaker card, PiP tile).
- `--shadow-lift` (`0 34px 60px -28px rgba(48, 16, 44, 0.52)`): Hero collage cards, incoming call card, floating control dock, and major dark panels.
- `--shadow-deep` (`0 30px 60px -24px rgba(5, 28, 26, 0.65)`): Deep-teal panels seated inside dark call rooms.

## Shapes
Generously rounded, sticker-friendly silhouettes throughout:
- Major panels and cards use `2.25rem–3rem` corner radii.
- Inner nested blocks and answer options use `1.15rem–1.75rem`.
- Buttons, chips, progress tracks, timers, and the call dock use full pill radii (`999px`).
- Dashed ticket dividers (`border-t-2 border-dashed`) with circular `.ticket-notch` cutouts appear on the Call Pass.
- Occasional tiny tilts (`-6deg` to `+4deg`) give hero collage cards, avatar badges, and sticker icons a physical pasted-on feel.

## Components
- **Buttons:** Tactile pill controls (`min-h: 3rem`, `.btn-lg` at `3.5rem`, `.btn-sm` at `2.5rem`) with Gabarito 700 type. Variants: `.btn-ink` (default primary on light), `.btn-cream` (primary on dark teal/berry), `.btn-berry` (accent primary), `.btn-line` / `.btn-line-light` (secondary outlined), and `.btn-danger` (end date). Hover lifts `-1px`; active scales to `0.985`; disabled drops to `0.5` opacity.
- **Choice Chips & Interest Pills:** Single-select `.chip-choice` pills and multi-select `.interest-choice` pills arranged in wrapping flex rows (`flex-wrap gap-2`) so every option stays crisp and single-line; checked state fills with plum ink and cream text (butter dot for multi-select check).
- **Answer Option Cards:** Tall pill-rounded radio rows (`.answer-choice`) with a circular trailing check dot; selected state switches to plum ink with a butter check dot.
- **Intent Cards:** Vertical stack of full-width `.intent-choice` cards with leading radio dot, bold title, and readable supporting description; checked state uses butter-soft tint and plum ink border.
- **Inputs:** Rounded text inputs (`.field-input`, `min-h: 3.25rem`, `1.15rem` radius) on paper fill; focus ring turns berry with a soft `4px` halo; invalid state uses danger border (`#b32646`) and inline `.field-error` message.
- **Call Pass (Signature):** Deep-teal ticket preview with Mira's pulsing avatar, live greeting, circular side notches, dashed divider, 2×2 call metadata grid, and live paper "Your vibe so far" footer reflecting selected interests and intent.
- **Floating Control Dock (Signature):** Centered fixed pill dock at the bottom of the connected three-way call containing Mute/Unmute (`aria-pressed`), Wave (fires floating heart animation + toast), and End Date actions.
- **Avatars & Icons:** Custom inline SVG character portraits (`Mira`, `Maya`, `You`) and uniform-stroke SVG icons (`src/components/icons.tsx`)—no emoji or glyph substitutes.

## Do's and Don'ts
### Do:
- **Do** keep one clear primary action per screen (answer call, pick answer & advance, end date, copy recap).
- **Do** use `flex flex-wrap gap-2` for text-length pill groups so labels stay single-line and balanced.
- **Do** keep captions, questions, and status text visible and live-announced (`aria-live="polite"`), respecting `prefers-reduced-motion`.
- **Do** label demo people, answers, and call simulation honestly without inventing real metrics or claims.
- **Do** keep focus rings themed (`#4f2bb8` on light surfaces, `#ffe7a1` inside `.on-dark` containers).

### Don't:
- **Don't** place uppercase eyebrows/kickers directly above section headings.
- **Don't** add decorative sequence numbers (`01`, `02`, `03`) where order carries no functional meaning.
- **Don't** use low-contrast gray or `<60%` alpha cream micro-labels on deep-teal surfaces.
- **Don't** position floating decorative sparkles behind header text, status pills, or soundwave bars.
- **Don't** ship dark swipe-deck layouts, profile grids, hard offset neobrutalist shadows, or audio-only call steps.
