# RoadReady

Tagalog-first reviewer and mock exam for the LTO Theoretical Driving Course (TDC), with an English toggle. Mobile-first PWA with a desktop layout.

Not an official app of the LTO or DOTr.

## Structure

```
apps/web           Astro + React islands + Tailwind (static site, Cloudflare Pages)
apps/mobile        Capacitor wrapper: the same web build as a native Android app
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

## Mobile app (Android)

The app bundles the web build, so it works fully offline. The Capacitor CLI needs Node 24+, and building the APK needs Android Studio or the Android SDK with JDK 21.

```sh
pnpm mobile:sync      # build the web bundle and copy it into the Android project
pnpm mobile:android   # open the project in Android Studio
pnpm mobile:apk       # debug APK in apps/mobile/android/app/build/outputs/apk/debug
```

CI builds a debug APK on every push to `main`: download it from the run's artifacts (`roadready-debug-apk`).

App id: `me.dheynorlanda.roadready`. iOS can be added later with `npx cap add ios` on a Mac.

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
  "id": "tdc-a001",
  "category": "karatula",
  "status": "draft | sample | published",
  "stem": { "tl": "…", "en": "…" },
  "choices": [{ "tl": "…", "en": "…" }],
  "answer": 0,
  "explanation": { "tl": "…", "en": "…" },   // optional
  "sign": "give-way.svg",
  "verified": null,
  "source": "…"
}
```

- `draft` questions are left out of the build. `sample` and `published` ship.
- `published` needs both languages and a `source`.
- Choices are shown in their stored order (A, B, C), like the real exam.
- The bank holds 118 questions transcribed from two TDC reviewer videos (Paps Nards, 2024 Parts 1 and 2), with English translations and the signs redrawn as SVG in `packages/content/signs/`.

`packages/content/exam-config.json` holds the mock exam presets: non-professional (40 items, 30 minutes) and professional (60 items, 60 minutes), both 75% to pass. These follow public LTO exam guides and are not confirmed by the LTO.

## Deploy (Cloudflare Pages)

- Build command: `pnpm build`
- Output directory: `apps/web/dist`
- Root directory: repository root
- Domain: `roadready.dheynorlanda.me`

When files in `apps/web/public` change, bump `VERSION` in `apps/web/public/sw.js`.
