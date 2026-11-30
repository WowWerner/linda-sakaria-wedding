# Linda & Sakaria — wedding invitation

Vite + React + TypeScript + Tailwind. Node 20.19+ (Vite 7); `.nvmrc` pins 22.

```bash
nvm use
npm install
npm run dev        # http://localhost:5173
npm test           # photo grouping + gallery layout tests
npm run build
```

## Love story photos

The timeline and the 3D gallery room are built from a shared Google Photos album.

```bash
npm run story:fetch -- "https://photos.app.goo.gl/<album link>"
```

This downloads every photo at 480 / 1024 / 2048 px (WebP) into `public/story/` and writes their dates to
`src/features/story/photos.json`. Re-run it whenever photos are added, removed or rotated in the album;
existing files are skipped. Chapters regroup automatically:

- photos taken within ~36 hours of each other form a **moment**;
- each year is a **chapter**; years with fewer than 6 photos merge into a neighbour,
  years with more than 36 split at their longest quiet gap.

Thresholds live in `DEFAULT_GROUPING` in `src/features/story/grouping.ts`.

## Words

Chapter titles and lines are in `src/data/story.ts`, keyed by chapter id (`"2017"`, `"2015-2016"`, `"2019-1"` …).
The current ones are placeholders. A chapter can also pin its cover photo with `coverId`.

## Where things are

| Area | Files |
|---|---|
| Envelope opening | `src/components/EnvelopeStage.tsx`, `src/components/envelope/`, `src/styles/envelope.css` |
| Story timeline | `src/features/story/StorySection.tsx`, `timeline/`, `story.css` |
| Gallery room (three.js, lazy-loaded) | `src/features/story/room/` (`engine.ts`, `hall.ts`, `plan.ts`) |
| Scroll effects | `src/lib/scrollFx.ts`, `src/components/Parallax.tsx`, `TiltCard.tsx`, `ScrollProgress.tsx` |
