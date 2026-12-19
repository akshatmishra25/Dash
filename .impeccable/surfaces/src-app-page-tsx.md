---
version: 1
slug: "src-app-page-tsx"
primary_target: "src/app/page.tsx"
related_targets: ["src/app/signup/page.tsx","src/app/call/page.tsx","src/app/recap/page.tsx"]
---

# Surface brief — Dash! speed blind dating flow

- **Scope:** Landing (`/`) → Sign-up (`/signup`) → Webcall (`/call`: incoming, Q&A, matching, connected 3-way call) → Date recap (`/recap`).
- **Mode:** Operate for sign-up and call; landing is the product's front door in the same world.
- **Audience:** Urban singles 22–35, playful, inclusive, design-minded, tired of swipe fatigue.
- **Job:** Get from "curious" to "I just had a real, low-pressure call with Mira and met someone" with one clear next step per screen.
- **Proof:** The flow itself is the proof; all people and details are synthetic demo content, not claims.
- **Constraints:** Browser-only prototype, local state, no backend; audio never the only channel (captions, visible questions, selectable answers); WCAG AA contrast; keyboard accessible; reduced-motion respected; reference pin for visual language only, no copied content or branding.

## Direction contract

- **THESIS:** A voice wingwoman who sets you up on a live three-way call, wrapped in a candy-pastel "set-up club" instead of the dark swipe-deck dating app or a sterile conferencing tool.
- **OWN-WORLD:** Warm blush, butter, tangerine, periwinkle, and deep teal on a cream ground; chunky rounded cards with soft dimensional shadows and generous pill radii; Gabarito display type over Nunito Sans body; glossy sticker badges, hand-drawn hearts, sparkles, squiggles, and soundwave motifs; a floating pill tab bar on app screens; deep teal owns the in-call surfaces.
- **STORY:** The visitor understands in one viewport that Dash! skips swiping — Mira calls in the browser, asks a few easy questions, and introduces you live to someone who fits. They start sign-up, answer Mira's questions in-call, and land in a three-way date with a clear recap afterward.
- **FIRST VIEWPORT:** Landing: soft blush ground with a left-aligned brand lockup, oversized Gabarito headline "Less swiping. More butterflies.", one-line promise, primary pill CTA "Start with a call" and quiet "See how it works" link; on the right, a layered collage of three tilted rounded app cards (Mira calling, question card, connected date card) over mint, butter, and lavender blobs. Mobile stacks the headline above a single tilted call card with the CTA above the fold.
- **FORM:** seed: none (pinned) — visual language pinned by the user's shared pin ("similar to the pin I shared", saved at `.impeccable/reference/pin-ui-reference.jpg`), with composition authored for this product.
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
