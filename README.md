# RoadReady

Tagalog-first reviewer and mock exam for the LTO Theoretical Driving Course (TDC), with an English toggle. Mobile-first PWA with a desktop layout.

Not an official app of the LTO or DOTr.

## Structure

```
apps/web           Astro + React islands + Tailwind (static site, Cloudflare Pages)
packages/content   Question bank, road sign SVGs, exam config, validator and build
```

Planned later: `apps/api` (AWS Lambda + DynamoDB, SAM) for Clerk sign-in and progress sync.

## Commands

```sh
pnpm install
pnpm dev        # builds bank.json, then starts the dev server
pnpm validate   # checks the question bank
pnpm build      # bank.json + static site in apps/web/dist
pnpm --filter @roadready/web build:preview   # same site with relative links, for sub-path hosts
```

## Features

- Reviewer by category with instant feedback and explanations
- Flashcards with Leitner spaced repetition (boxes 1–5: 0, 1, 3, 7, 14 days)
- Timed mock exam with question navigator, result breakdown and mistakes list
- Mistakes list, road sign gallery, progress and exam history
- Tagalog/English toggle, offline support (service worker), installable
- Progress is saved in `localStorage` on the device until sign-in is added

## Content

Questions live in `packages/content/questions/<category>.json`:

```json
{
  "id": "sig-stop",
  "category": "karatula",
  "status": "draft | sample | published",
  "stem": { "tl": "…", "en": "…" },
  "choices": [{ "tl": "…", "en": "…" }],
  "answer": 0,
  "explanation": { "tl": "…", "en": "…" },
  "sign": "stop.svg",
  "verified": "2026-12-17",
  "source": "…"
}
```

- `draft` questions are left out of the build. `sample` and `published` ship.
- `published` needs both languages and a `verified` date.
- Choices are shuffled in the app, so `answer` can be any index.
- The current 18 questions are **samples** to build against. Replace them with the reworded questions from the approved videos.

`packages/content/exam-config.json` holds the exam size, time limit and passing score. The values are placeholders until the official numbers are confirmed.

## Deploy (Cloudflare Pages)

- Build command: `pnpm build`
- Output directory: `apps/web/dist`
- Root directory: repository root
- Domain: `roadready.dheynorlanda.me`

When files in `apps/web/public` change, bump `VERSION` in `apps/web/public/sw.js`.
