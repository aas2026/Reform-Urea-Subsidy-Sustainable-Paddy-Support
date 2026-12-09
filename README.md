# My Paddy Field: Sustainable Paddy Score Card (MVP)

Capstone: **Reform Urea Subsidy: Sustainable Paddy Support at IADA Seberang Perak**

A field officer signs in, ticks the sustainable-practice activities a (fictional) farmer completed on
one sample plot in one season, and sees, live, how each activity adds up to a transparent score out
of 100, in English or Bahasa Melayu. It puts the slide's **Test → Recycle → Reward** pathway on one screen.

**Live demo:** https://my-paddy-field.vercel.app
**Demo sign-in:** `officer.demo@example.com` (or staff ID `FO-0001`), password `demo1234`.
The account is fictional and printed on the sign-in page on purpose: it is a demo gate, not real security.

**Presenting?** Follow [`docs/DEMO-SCRIPT.md`](docs/DEMO-SCRIPT.md) (about 6 minutes, with likely questions).

<img src="docs/screenshots/score-card-laptop.png" alt="Score card on a laptop: 75 out of 100, Good practice" width="640"> <img src="docs/screenshots/score-card-phone.png" alt="The same score card on a phone" width="180">

## What it does

| Feature | Where to look |
|---|---|
| Sample farmer, plot ID and season (all fictional) | Top of the score card |
| Five categories with the slide's weights (25, 25, 20, 20, 10) and ten activities | `src/data/scorecard.ts` |
| Live points per activity, category subtotals and total out of 100 | `src/lib/score.ts` (pure functions) |
| Practice band (Strong, Good, Developing, Getting started), never an eligibility decision | `docs/ARCHITECTURE.md` 5.1 |
| "How the score works" panel, generated from the same config | `docs/ARCHITECTURE.md` 5.2 |
| Slide guidance: soil pH 5.3 to 6.1, no open burning (shown, not scored) | `docs/ARCHITECTURE.md` 4.1 |
| One-page A4 print summary; "Save as PDF" from the browser | `docs/ARCHITECTURE.md` 7.1 |
| English and Bahasa Melayu; ticks stay when switching | `src/i18n/dictionary.ts` |
| Phone-friendly: 44px tap targets, keyboard use, WCAG AA checks | `docs/ARCHITECTURE.md` 9.1 |
| Demo sign-in, reset, friendly not-found page | `src/lib/auth.ts`, `src/app/` |
| Prototype: crop record (sowing date, variety, expected harvest) and yield up or down against last season, on the "Crop & yield" tab | `docs/ARCHITECTURE.md` 13 |

The score is **activity completion**. It is not an eligibility decision and does not measure yield or
income values. Category weights come from the capstone slide; activity points and bands are proposed
demo defaults until the pilot team confirms them (the yellow "demo score" banner says so).

Out of scope for the MVP (`BRIEF.md`): real accounts, shared records, evidence uploads, multi-plot
reporting, government systems, eligibility decisions and payments. Nothing about farmers is stored; the crop
prototype keeps season records for the fictional sample plot only.

## Documents

| File | What it is for |
|---|---|
| `BRIEF.md` | What the app does, for whom, and the acceptance criteria |
| `docs/ARCHITECTURE.md` | How it is built, key decisions, definition of done, open questions |
| `docs/TICKETS.md` | Build order and status of each ticket |
| `docs/DEMO-SCRIPT.md` | Step-by-step demo for the capstone presentation |
| `docs/SMOKE-TEST.md` | 5-minute check before each release, plus the user acceptance and field-officer checks |
| `docs/screenshots/` | Current screens, used in this README |
| `docs/mockups/` and `/prototype` | Original design screens and the clickable prototype (no server) |
| `AGENTS.md` | House rules for AI coding agents (Claude reads it through `CLAUDE.md`) |

## Run it locally

Node.js 22 LTS (see `.nvmrc`).

```bash
npm ci               # install exactly what package-lock.json lists
npm run dev          # http://localhost:3000
npm run check        # lint, type check, unit tests, production build
npm run test:e2e     # acceptance and accessibility checks in a real browser (laptop and phone sizes)
```

First time running the browser tests: `npx playwright install chromium`.
The score card needs no environment variables. The crop prototype saves to Neon when `DATABASE_URL` is set
in a local `.env` (copied from `.env.example`; never commit it); without it, it keeps records in memory
and shows "Demo mode".

## Changing weights and activity points

Everything lives in `src/data/scorecard.ts`:

- `categories[].weight` is the category weight from the capstone slide. The five must add to 100.
- `categories[].activities[].points` are the proposed demo activity points. In each category they
  must add to that category's weight.
- `ratingBands` holds the band thresholds (highest first, the last starts at 0).
- Set `DEMO_DEFAULTS = false` to hide the "demo score" banner once the pilot team confirms the points.

`npm test` fails if the weights don't add to 100, a category's points don't match its weight, the
bands leave a gap, or `docs/DEMO-SCRIPT.md` promises a total the scoring no longer gives. The
"How the score works" panel and the print summary update themselves.

Text in Bahasa Melayu lives in `src/i18n/dictionary.ts` (screens) and `src/data/scorecard.ts`
(categories, activities and guidance). The Malay wording is a draft awaiting review (ticket #6).

## How we work

- Every change goes on a branch and through a pull request; see the definition of done in
  `docs/ARCHITECTURE.md` section 10.
- GitHub Actions runs `npm run check` and the browser tests (including accessibility) on every pull request.
- A different AI model reviews the diff before merging.
- Merging to `main` deploys production on Vercel. Run `docs/SMOKE-TEST.md` on the preview first.

## Deploy on Vercel

Vercel builds from GitHub, never from direct uploads: `main` is production and each pull request gets
a preview URL. Pages are served from Vercel's CDN; the sign-in check runs in Singapore (`sin1`, set in
`vercel.json`). `DATABASE_URL` and `DATABASE_URL_UNPOOLED` are set as Sensitive environment variables
in the Vercel project (`docs/ARCHITECTURE.md` 6.1).

Deployment Protection (Vercel Authentication) covers previews only: anyone can open production at
https://my-paddy-field.vercel.app, while pull request previews need a Vercel login on the team. If
reviewers ever see a Vercel login page on production, check Project Settings > Deployment Protection.

All farmer, plot and season data is fictional.
