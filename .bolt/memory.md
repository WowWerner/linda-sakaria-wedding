# Project memory

## Product intent & audience

- Digital wedding invitation recreation with 3D envelope opening animation and custom animations throughout.
- Audience: wedding guests receiving the digital invitation; experience should feel premium and memorable.
- Built on Vite + React (JSX + Tailwind).

## Brand personality & voice

- Elegant, refined, celebratory; wedding-appropriate warmth.
- Visual motifs include gold borders and floral corner decorations on the invitation card.

## Visual design & UX direction

- Envelope animation: top flap opens while bottom flap stays closed; only top flap folds back.
- Card emergence: card rises out of envelope pocket; envelope partially sinks so card visibly slides up. Lower portion of card stays tucked behind side/bottom flaps until scroll, then grows into full invitation.
- Z-index is critical: top flap must go behind card after opening; card lower edge behind side/bottom flaps for realistic pocket effect.
- Countdown section: uses a deep blue background (preferred over photo). Photo file remains in project for potential reuse.
- Invitation card color: white was tried as an experiment; warm ivory is the alternative. Corner flowers and gold border should remain visible regardless of card color choice.
- Page background was temporarily set to white to preview appearance.

## Decisions, constraints & rationale

- Reverted countdown section from photo back to original deep blue color per user request.
- Bottom envelope flap locked closed because only the top should open for realism.
- Applied combined translate/scale choreography (card rises, envelope sinks) instead of z-index alone to sell the "card coming out of envelope" effect.
- White card option applied to entire invitation card (not just text area) to avoid hiding corner flowers and gold border.
- Framework constrained to Vite+React, Tailwind, lucide-react; no extra UI packages unless necessary.

## Open questions & assumptions

- White vs. warm ivory card: user previewing white; final preference unconfirmed.
- Animation timing for envelope/card choreography could not be verified in-context; user asked to tap through and check.
- Overall page background color (white vs. original) final choice pending.
- Reference examples exist but not yet specified in detail; further animation/visual fidelity may be requested.
## Update 2026-11-30 (outside Bolt)

- Love story: photos come from a shared Google Photos album via `npm run story:fetch` (self-hosted WebP in public/story, dates in src/features/story/photos.json). Grouping into moments/chapters is automatic (src/features/story/grouping.ts); chapter wording in src/data/story.ts is placeholder until the couple supply their own.
- "Our Story" timeline sits after the Couple section and replaced the old 4-photo Gallery section; bottom nav "Gallery" became "Story".
- Gallery room is a lazy-loaded three.js hall (the one extra dependency, `three`), with a Browse grid fallback and a swipeable photo viewer.
- Envelope: wax seal cracks and its top piece rides away with the curling two-segment top flap (no shattering, no particle burst: removed at the couple's request); stronger light bloom; phase timings unchanged.
- `main { overflow-x: clip }` stops slide-in reveals widening the page on phones (it was cutting off fixed UI).
