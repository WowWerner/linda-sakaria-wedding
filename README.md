# Linda & Sakaria — wedding invitation

Vite + React + TypeScript + Tailwind. Node 20.19+ (Vite 7); `.nvmrc` pins 22.

```bash
nvm use
npm install
npm run dev        # http://localhost:5173
npm test           # photo grouping + gallery layout tests
npm run build
```

## Publishing

The repo is connected to Vercel: every push to `main` goes live at https://linda-sakaria-wedding.vercel.app
within a minute or two, and pushes to other branches get their own preview link. Environment variables
(Supabase URL/key, SMSPortal keys) live in the Vercel project settings, never in the repo.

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

## Supabase setup (RSVP texts and photo reactions)

The site needs `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (in `.env`, never committed).

1. **Database**: apply `supabase/migrations/20261130170000_rsvp_sms_and_photo_reactions.sql`
   (Supabase dashboard → SQL editor, or `supabase db push`). Until it is applied the reaction buttons stay
   hidden and RSVPs still save as before.
2. **SMSPortal**: in your SMSPortal account create a REST API key (Client ID + API Secret), then:

   ```bash
   supabase secrets set SMSPORTAL_CLIENT_ID=... SMSPORTAL_API_SECRET=...
   supabase secrets set SMSPORTAL_TEST_MODE=true     # optional: SMSPortal checks the send but texts nobody
   supabase secrets set SMSPORTAL_SENDER_ID=LindaSak  # optional, max 11 chars, needs SMSPortal approval
   supabase functions deploy rsvp-sms
   ```

   Remove `SMSPORTAL_TEST_MODE` (`supabase secrets unset SMSPORTAL_TEST_MODE`) to go live. Each reply's SMS
   outcome is stored on the `rsvps` row (`sms_status`, `sms_error`). Limits: one text per reply, one per
   number per day, 60 per hour in total, and only within 15 minutes of the reply.
   The wording lives in `supabase/functions/_shared/sms.ts` (keep the date and venue in step with `src/data/wedding.ts`).

## Where things are

| Area | Files |
|---|---|
| Envelope opening | `src/components/EnvelopeStage.tsx`, `src/components/envelope/`, `src/styles/envelope.css` |
| Story timeline | `src/features/story/StorySection.tsx`, `timeline/`, `story.css` |
| Gallery room (three.js, lazy-loaded) | `src/features/story/room/` (`engine.ts`, `hall.ts`, `plan.ts`) |
| Scroll effects | `src/lib/scrollFx.ts`, `src/components/Parallax.tsx`, `TiltCard.tsx`, `ScrollProgress.tsx` |
| Photo reactions | `src/features/story/reactions.ts`, `room/ReactionBar.tsx`, migration above |
| RSVP texts | `supabase/functions/rsvp-sms/`, `supabase/functions/_shared/sms.ts` |
