# My Paddy Field: Sustainable Paddy Score Card (MVP)

Capstone: **Reform Urea Subsidy: Sustainable Paddy Support at IADA Seberang Perak**

One-screen demo where a field officer signs in, records the activities a (fictional) farmer
completed on one sample plot in one season, and sees live category subtotals and a
total score out of 100, in English or Bahasa Melayu.

**Demo sign-in:** `officer.demo@example.com` (or staff ID `FO-0001`) with password `demo1234`.
The account is fictional and printed on the sign-in page on purpose: it is a demo gate, not real security.

See `BRIEF.md` for the full brief and acceptance criteria.

The clickable design prototype (all screens, EN / BM, no server) ships with the app at
`/prototype`, from `public/prototype/index.html`.

## Run it

Node.js 22 LTS (see `.nvmrc`).

```bash
npm ci               # install exactly what package-lock.json lists
npm run dev          # http://localhost:3000
npm run check        # lint, type check, unit tests, production build
npm run test:e2e     # BRIEF.md acceptance checks in a real browser (laptop and phone sizes)
```

First time running the browser tests: `npx playwright install chromium`.

## How we work

- House rules for AI agents: `AGENTS.md` (Claude reads it through `CLAUDE.md`).
- Architecture and definition of done: `docs/ARCHITECTURE.md`.
- Every change goes on a branch and through a pull request. GitHub Actions runs `npm run check` and the browser tests. A different AI model reviews the diff before merging.
- Merging to `main` deploys production on Vercel. Run `docs/SMOKE-TEST.md` on the preview first.

## Changing weights and activity points

Everything lives in `src/data/scorecard.ts`:

- `categories[].weight` is the category weight from the capstone slide. The five must add to 100.
- `categories[].activities[].points` are the proposed demo activity points from BRIEF.md. In each
  category they must add to that category's weight.
- Set `DEMO_DEFAULTS = false` to hide the "demo score" banner once the pilot team confirms the points.

Text in Bahasa Melayu lives in `src/i18n/dictionary.ts` (screens) and `src/data/scorecard.ts`
(categories and activities). The Malay wording is a draft; check it before presenting.

`npm test` fails if the weights don't add to 100 or a category's points don't match its weight.
It also checks that an empty checklist scores 0, each activity adds exactly its points, and a
complete checklist scores 100.

## Deploy on Vercel

Every deploy goes through GitHub: Vercel builds from the repository, never from direct uploads.
Import the GitHub repository at https://vercel.com/new. Vercel detects Next.js; keep the
default root directory and use `main` as the production branch. No environment variables are
needed. Each pull request gets its own preview URL; check it with `docs/SMOKE-TEST.md`. Pages are
served from Vercel's CDN; the sign-in check runs in Singapore (`sin1`, set in `vercel.json`).

All farmer, plot and season data is fictional.

## Design mockups

Static screenshots of every screen are in `docs/mockups/`. The clickable version is
`public/prototype/index.html`, served at `/prototype`.
