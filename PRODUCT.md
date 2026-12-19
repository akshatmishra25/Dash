# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Urban singles aged 22–35 who are playful, inclusive, and design-minded, and who are tired of swipe fatigue and profile browsing. They are on a phone or laptop in a relaxed moment and want a low-effort, human-feeling way to meet someone new. Primary user in the first flow: a newly signed-up dater waiting for a call in the browser.

## Product Purpose

Dash! is speed blind dating with a voice matchmaker. A dater signs up, receives a webcall from Mira — a warm, witty voice agent — answers a few basic dating-profile questions by voice, and is then connected on the same call to another dater who is online with Mira. Success for this surface is a clear, low-pressure, end-to-end flow that makes the call feel human, safe, and fun, and leaves the user with a concrete recap of the connection.

## Positioning

Voice-first matchmaking in the browser. No swiping, no browsing a catalog of faces: Mira gets to know you in a short conversation and introduces you live to someone who fits. The mechanism is the live three-way webcall, not a profile grid.

## Stack

Next.js 16.5.3 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4. Existing repository scaffold.

## Operating Context

Browser-based web app on mobile and desktop. Sign-up takes under a minute; the webcall arrives in the browser with a ringing state, then runs as a live call with transcript, mute, and end-call controls. Voice, telephony, matching, and accounts are handled by other people and are out of scope for this frontend. The prototype uses clearly synthetic demo data and local state; no real calls, accounts, or matches exist.

## Capabilities and Constraints

- Clickable front-end flow: landing → sign-up → incoming webcall from Mira → live Q&A with Mira → matching wait → connected three-way call with Mira and another dater → date recap.
- Mocked, local-state interactions only. The sample match and compatibility details are illustrative synthetic demo content, not real people or claims.
- No made-up pricing, member counts, testimonials, benchmarks, or safety certifications.
- Do not imply real recording, transcription, or emergency services; present demo behavior honestly.
- Visual direction is pinned to the shared Pinterest pin saved at `.impeccable/reference/pin-ui-reference.jpg`: pastel mobile-app collage with rounded cards, chunky rounded sans-serif type, soft dimensional icons, and floating bottom navigation.
- User confirmed audience: urban 22–35. Voice agent persona: Mira, warm wingwoman. Flow scope: full flow including landing and recap.

## Brand Commitments

- Product name: Dash!
- Voice agent: Mira — warm, witty wingwoman; a friend setting you up, not a game-show host or corporate concierge.
- Visual reference: `.impeccable/reference/pin-ui-reference.jpg` (Pinterest pin 1108378158347283976, "How to Learn UI UX" by Buttons Have Neighbors | UI Kits). Reference is for tone and visual language only; no content, branding, or exact layouts are copied.
- Copy voice: warm, quick, lightly flirty, inclusive, never sleazy or pressure-heavy.

## Evidence on Hand

- `.impeccable/reference/pin-ui-reference.jpg` — user-supplied visual reference (736×981 collage of six pastel mobile learning-app screens).
- All dater, match, and conversation content in the UI is authored demo material and must be treated as synthetic.

## Product Principles

1. **A friend setting you up, not a form.** Every step should feel like a warm nudge from Mira; keep language conversational and the effort low.
2. **Voice first, text always there.** The call is the main event, with visible questions, answer choices, and captions so the flow works with sound off or on.
3. **One clear next step per screen.** Ringing → answer, question → answer, connected → talk or wrap up.
4. **Playful outside, calm inside.** Candy-pastel surfaces earn attention on landing and sign-up; call screens stay legible and steady so nerves settle.
5. **Honest prototype.** Demo identities and simulated agent responses are labelled or obviously sample content; nothing pretends a real backend exists.

## Accessibility & Inclusion

- Aim for WCAG 2.1 AA contrast on text and controls (4.5:1 body, 3:1 large).
- Full keyboard operation, visible focus rings, and semantic controls/labels.
- `prefers-reduced-motion` respected for pulsing rings, waveforms, and transitions.
- Call content is never audio-only in the UI: live captions/transcript and selectable answers are always displayed.
- Inclusive language and options for gender identity and who the dater wants to meet; no assumptions in labels.
