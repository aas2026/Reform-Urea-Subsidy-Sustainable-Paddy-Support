# Architecture: My Paddy Field score card

**Capstone:** Reform Urea Subsidy: Sustainable Paddy Support at IADA Seberang Perak
**Status:** MVP draft, 3 December 2026 (updated: demo sign-in, English / Bahasa Melayu; agreed tickets and build order in section 12). 4 December 2026: Neon Postgres database connected but not yet used (section 6.1). 4 December 2026: print summary (7.1), accessibility pass (9.1), demo script (`docs/DEMO-SCRIPT.md`)
**Read with:** `BRIEF.md` (what the app does and for whom) and `AGENTS.md` (house rules)

## 1. Purpose in one sentence

A field officer signs in, ticks the sustainable-practice activities a farmer completed in one season, and sees, live, how each activity adds up to a transparent score out of 100, in English or Bahasa Melayu. This puts the slide's **Test → Recycle → Reward** pathway on one screen.

## 2. The system on one page

```
Browser (field officer, laptop or phone)
  /sign-in         SignInForm: demo officer email or staff ID + password
  /                AppBar (who is signed in, EN/BM switch, sign out) + ScoreCard
    ScoreCard      client component; hand ticks in memory plus activities earned by saved records (section 13.5)
                   PaddyScene, score gauge, ScoreBreakdown and category rings (section 7.2)
      reads        src/data/scorecard.ts   typed config: sample case, 5 categories, 10 activities (EN + BM)
      calls        src/lib/score.ts        pure functions: subtotal, total, validate
  /anything-else   friendly "Page not found"
  Language         src/i18n: dictionary (EN + BM); choice saved in the browser (localStorage)

Vercel server (Singapore, sin1)
  src/proxy.ts     no session cookie: / redirects to /sign-in; signed in: /sign-in redirects to /
  src/app/actions.ts  signIn checks the demo account and sets an HttpOnly cookie; signOut deletes it
  src/lib/auth.ts  the one fictional officer account
  src/lib/db.ts    Neon Postgres connection (DATABASE_URL); connected, not used by any page yet

GitHub   code and history; every pull request runs CI (lint, types, tests, build, browser tests)
   |
   v  builds each branch (preview) and main (production)
Vercel   serves the pages from its CDN; proxy and sign-in actions run in sin1
   |
   v  DATABASE_URL (Vercel environment variable, never in Git)
Neon     Postgres project icy-truth-07153652; no tables or queries yet (section 6.1)
```

The app is **connected to a Neon Postgres database but does not use it yet**: no page reads or writes it, and nothing about farmers or officers is stored. The only server code in use is the demo sign-in: a redirect check and two small actions. The pages themselves are pre-rendered at build time.

## 3. From brief to architecture

| BRIEF.md says | How the architecture answers it |
|---|---|
| Show the sample farmer, plot ID and season | A fictional `farmer` object in `scorecard.ts`, shown at the top of the page |
| Group checkboxes under the five categories, with points beside each | One `<fieldset>` per category, one labelled checkbox per activity, showing earned / available points |
| Update the score immediately | The set of ticked IDs (hand ticks plus activities earned by saved records, section 13.5) lives in the browser. Each render calls `score.ts` for every subtotal and the total |
| Unchecking removes its points | The score is always recalculated from the current selection. Nothing is added or subtracted step by step |
| Reset clears everything; reload starts at 0 | Reset empties the hand ticks, and they are not saved, so a reload clears them too. Points from saved records stay until the record is removed (section 13.5); with no records both return 0/100 |
| Readable on a phone | One-column layout below 480px; every control (rows, buttons, language switch) at least 44px; muted text about 7:1 contrast for outdoor reading; tested at phone size (section 9.1) |
| *Added after the brief:* officers sign in | Demo sign-in with one fictional account; no database (section 6) |
| *Added after the brief:* Bahasa Melayu | Every label in EN and BM; switch on sign-in and in the app bar; ticks stay when switching |
| Show a rating band with the score | `ratingBand(total)` in `score.ts`, bands in `scorecard.ts`, shown under the total (section 5.1) |
| Explain where the score came from | "How the score works" panel generated from the config (section 5.2) |
| Show the slide's soil and burning guidance | Guidance text on two categories, not scored (section 4.1) |
| Print a one-page summary | "Print summary" button; browser print with an `@media print` stylesheet, no server code (section 7.1) |

## 4. Data model

The whole score card is one typed configuration file, `src/data/scorecard.ts`.

```ts
type Bilingual = { en: string; ms: string };
type Activity = { id: string; label: Bilingual; points: number; record?: "soil" | "yield" | "photos" };
type Category = { id: string; name: Bilingual; weight: number; activities: Activity[]; guidance?: Bilingual };
```

| Category | Weight (slide) | Activities and points (BRIEF.md demo defaults) |
|---|---:|---|
| Soil health | 25 | Complete a soil test (10) · Record soil pH and nutrient results (15) |
| Fertiliser efficiency | 25 | Record the soil-based fertiliser recommendation (10) · Follow the recommended application rate (15) |
| Straw recycling | 20 | Recycle paddy straw using an agreed method (15) · Record the recycling method and quantity (5) |
| Farmer outcomes | 20 | Record harvest yield in t/ha (10) · Record farm income for the season (10) |
| Environmental performance | 10 | Water-quality observation (5) · Field biodiversity observation (5) |
| **Total** | **100** | |

**Rules the tests enforce:**
- The weights add to 100.
- Each category's points add to its weight.
- Activity IDs are unique.

### 4.1 Guidance from the slide (shown, not scored)

The capstone slide also gives field guidance. It is shown as **guidance text only**, under the category heading, with no checkbox and no points. The 100-point weights and activity points above do not change.

| Category | Guidance text (EN draft) |
|---|---|
| Soil health | Target soil pH 5.3 to 6.1 (slide baseline for IADA Seberang Perak). |
| Straw recycling | No open burning. Break down straw without burning. |

In the config this is an optional `guidance?: Bilingual` on `Category` (EN + BM; the BM is a draft for the reviewer, section 11). `ScoreCard` shows it in a `<p class="guidance">` labelled "Guidance (not scored)" / "Panduan (tiada markah)" (`guidanceLabel` in the dictionary), and the category's `<fieldset>` points to it with `aria-describedby` so screen readers hear it with the checkboxes. `score.ts` never reads it.

- `validateConfig()` flags guidance that is missing its English or Bahasa Melayu text.
- Tests check that adding it leaves the weights at 100, each category's points equal to its weight, and ticking every box still gives 100/100; browser tests check both languages, laptop and phone, and that the guidance has no checkbox.

## 5. Scoring

```
activity earned   = points if ticked, else 0
category subtotal = sum of earned points in the category
overall score     = sum of the five subtotals (0 to 100)
```

`src/lib/score.ts` holds this logic as small pure functions. They take the config and the ticked IDs, and return numbers. They never touch the page. That keeps the maths in one place, easy to test and easy to explain to a reviewer.

The result is a **demo score of activity completion**. It is not an eligibility decision. The page says so in a banner until the pilot team confirms the points (`DEMO_DEFAULTS` flag).

### 5.1 Rating band

The total is also shown as a rating band, so a reviewer can read the result at a glance.

| Total | Band (EN) | Band (BM, draft) |
|---|---|---|
| 80 to 100 | Strong practice | Amalan kukuh |
| 60 to 79 | Good practice | Amalan baik |
| 40 to 59 | Developing practice | Amalan sedang berkembang |
| 0 to 39 | Getting started | Peringkat awal |

- The thresholds are **proposed demo defaults**, confirmed with the pilot team together with the activity points (section 11). The slide's illustrative 78.8 falls in "Good practice", which matches the slide's own "Good".
- Band labels describe **practice**, never eligibility. The slide's "(Eligible for incentive)" wording is deliberately **not** used. No label may say eligible, approved, qualified, rejected or similar, and the "not an eligibility decision" note stays beside the band.
- Thresholds live in `src/data/scorecard.ts` (`ratingBands`, highest first, each with its lowest total). `src/lib/score.ts` has a pure `ratingBand(total)` that returns a band ID; totals outside 0 to 100 fall in the nearest band. Labels come from the dictionary (`bandLabelKey` in `src/i18n/dictionary.ts`).
- The score card shows the band under the total, updating as boxes are ticked, with the note "Describes farming practice only. Not an eligibility decision." beside it. The note stays even after `DEMO_DEFAULTS` is switched off.
- Tests: the bands cover 0 to 100 with no gaps or overlaps, and the boundaries (0, 39, 40, 59, 60, 79, 80, 100) land in the right band.

### 5.2 "How the score works" panel

A collapsible panel (`<details>`) under the score, for reviewers. It explains, in EN and BM:

1. Each ticked activity earns its full points; unticked earns 0.
2. Category subtotal = sum of its earned points; total = sum of the five subtotals, out of 100.
3. The category weights come from the slide; the activity points and bands are demo defaults.
4. The rating band table from section 5.1.
5. This is a score of activity completion, not an eligibility decision or a measure of yield or income values.

The numbers in the panel are **generated from the config**, not typed into the text, so the panel cannot drift from the scoring. No scoring maths in the component: it reads `score.ts` and `scorecard.ts`.

- Built in `src/components/HowScoreWorks.tsx`, closed by default, between the demo banner and the farmer profile. It covers all five items above: the earning rule, the subtotal and total rule (with a table of points per activity, grouped by category, with each category's maximum and the total), where the numbers come from, the band table, and the note. The new BM text is a draft for ticket 6.
- Dictionary text for the panel (`how*` keys) holds no digits. Numbers go in through `{placeholders}` filled by `fill()` in `src/i18n/dictionary.ts`, which throws if a value is missing. Band ranges come from the pure `bandRanges(max)` in `score.ts`.
- Tests (`src/lib/how.test.ts`, `e2e/how.spec.ts`): band ranges match `ratingBand()` at every edge and follow a changed threshold; no digits or eligibility words in the panel text; EN and BM use the same placeholders; the panel opens, closes, does not change the score, and switches to BM.

## 6. Where things run, and why it is safe

| Part | Runs in | Holds |
|---|---|---|
| Page, checklist, scoring | Visitor's browser | Ticked IDs, in memory only; language choice in localStorage |
| Sign-in check and redirects | Vercel server, Singapore (`sin1`) | Nothing stored; reads and sets one cookie |
| Hosting | Vercel CDN (static files) | Built HTML, CSS, JS |
| AI first reading of photos | Anthropic API (Claude Opus 5.5), called from the `sin1` server | Nothing kept by the app beyond the reading; needs `ANTHROPIC_API_KEY` (section 13.4) |
| Code and checks | GitHub and GitHub Actions | Source, tests, history |
| Database | Neon Postgres (project icy-truth-07153652) | Nothing yet; connection only (section 6.1) |

Nothing in the browser is a security control. That is acceptable here because the app stores nothing, sends nothing and decides nothing official. All data is fictional. The only secrets are the Neon connection strings (section 6.1).

**About the demo sign-in.** The password is checked on the server, the error message never says which part was wrong, and the session cookie is `HttpOnly`, `Secure` in production and `SameSite=Lax`, so page scripts cannot read it. But the demo account is printed on the sign-in page and the cookie holds a fixed value, so this is a **demo gate, not a security control**. Real accounts would need a database, hashed and salted passwords, rate limits on sign-in, and signed sessions (Build With Me 3.6, 3.7, 4.4).

### 6.1 Database connection (Neon)

Added 4 December 2026 at the project owner's request. The app is **connected** to a Neon Postgres project but **no feature uses it yet**.

| Item | Where |
|---|---|
| `DATABASE_URL` (pooled) | Vercel environment variables (Production, Preview, Development), type Sensitive |
| `DATABASE_URL_UNPOOLED` (direct, for migrations and admin tools) | Vercel environment variables, same targets |
| Local development | `.env` copied from `.env.example`; `.env*` is git-ignored except `.env.example` |
| Code | `src/lib/db.ts`: `getSql()` returns a query function from `@neondatabase/serverless`; server code only |

Rules:
- Connection strings are never committed, printed in logs or sent to the browser. `src/lib/db.ts` is imported only from server code.
- Previews and production currently share the same database (main branch). Before any feature writes data, give previews their own Neon branch.
- This does **not** bring anything in section 8 into scope. Storing anything (shared records, real accounts, farmer data) is a new idea: write it into this file first (section 8 rule), with a schema, who can read it, and how personal data is kept out or protected.



| Decision | Why | Trade-off |
|---|---|---|
| Next.js App Router with TypeScript, one client component | Brief requires it; types catch config mistakes early | Heavier than plain HTML for one page |
| Config file, not a database | Weights and points change rarely and must be reviewable in Git | Changing points needs a code change and redeploy |
| Neon Postgres connected ahead of any feature that uses it (section 6.1) | Project owner's request; ready for later tickets | One secret to manage in Vercel; no data stored yet |
| Recalculate from the selection every time | Unticking can never leave stale points | None at this size |
| No persistence | Brief: selections reset on reload; avoids storing farmer data | An officer can't save a session |
| Demo sign-in, no database | Reviewers see the sign-in flow without storing anyone's details | Anyone who reads the page can sign in; not for real use |
| Language choice in the browser | No account settings to store it in | Each browser remembers its own choice |
| Server code pinned to Singapore (`sin1`, `vercel.json`) | Closest region to Perak | None |
| Rating band labels describe practice, not eligibility | The MVP decides nothing official (section 8) | Reads less "final" than the slide's "Eligible for incentive" |
| Slide guidance (pH, no burning) as text, not scored activities | Keeps the agreed 100-point weights unchanged | Burning is not rewarded or penalised in the demo score |
| Print/PDF summary through the browser's print (`@media print` stylesheet, `window.print()`) | No server code, no PDF library, nothing stored | Layout depends on the browser (section 7.1) |
| Paddy scene, gauge, rings and breakdown drawn in inline SVG and CSS, no 3D or animation library (section 7.2) | Original artwork, no image downloads, light on phones; still pre-rendered and client-side | Simple flat-shaded "3D" (layers, depth, tilt), not a true 3D model |

### 7.1 Print summary

- A **Print summary** / **Cetak ringkasan** button beside Reset calls `window.print()`. The hint under it says to choose "Save as PDF" in the print window; the PDF comes from the browser.
- `src/components/PrintSummary.tsx` is put on the page only between the browser's `beforeprint` and `afterprint` events (so Ctrl+P / Cmd+P work too), and the screen and screen readers never get a second copy of the card. It shows the sample case, each category's ticked activities (or "None ticked"), subtotals, the total, the band with its "not an eligibility decision" note, the demo-score note while `DEMO_DEFAULTS` is on, and "Printed by Officer Demo (FO-0001) on <date>".
- Numbers come from `score.ts` (`categorySubtotal`, `tickedActivities`); no scoring maths in the component.
- The `@media print` rules in `globals.css` print only the summary, on one A4 page. If a browser never fires `beforeprint`, the `:has()` rule falls back to printing the score card as it is on screen, without its buttons. On screen the summary is always hidden, even if a browser misses `afterprint`.
- If the browser has no print window (some in-app browsers), the hint turns into an alert that says to open the page in Chrome, Edge or Safari.
- Nothing is stored or sent. Tests: `src/lib/score.test.ts` (`tickedActivities`) and `e2e/print.spec.ts` (content, language, one A4 page, no network request, no print window).

### 7.2 Visual design: paddy field scene and infographics

Added 4 December 2026 at the project owner's request ("more 3D, interactive, friendlier, with infographics and a paddy field view"). It changes only how the score is shown; `score.ts` and `scorecard.ts` are untouched.

- **Hero paddy scene** (`src/components/PaddyScene.tsx`): three SVG layers (hills and sun, terraces and water, near paddy). The near stalks grow from seedlings to tall golden rice as `total / max` rises. Layers move at different speeds when the page scrolls, and with the mouse on laptops, for a sense of depth. The scene is decorative (`aria-hidden`) and says nothing the numbers do not.
- **Score gauge**: the total sits beside a ring that fills to `total / max`, with the practice band and its "not an eligibility decision" note. The ring is decorative; the live region still announces the number and band as text.
- **Score breakdown** (`src/components/ScoreBreakdown.tsx`): the farmer's one plot, tilted back with CSS perspective. Each category is a strip across it, as wide as its weight, and paddy grows up the strip as `categorySubtotal` rises (changed 9 December 2026 at the owner's request: one plot, not 100 small plots). A text legend carries the same numbers. Under it, the slide's **Test → Recycle → Reward** pathway in three steps.
- **Category cards**: an icon and colour per category (`src/components/CategoryIcon.tsx`, `data-category` in `globals.css`), a ring that fills with the subtotal, and activity rows as large tiles; ticking one fills the box with a sprout. On laptops the cards tilt slightly under the mouse (`src/components/useTilt.ts`).
- **Every page** (round 2, 9 December 2026): the soil, photo and crop pages open with a compact paddy banner (`src/components/PageHero.tsx`) holding the title, intro and a page icon; the app bar and menu carry matching line icons.
- **Infographics on the new pages** (`src/components/Infographics.tsx`): a pH ruler with the 5.3 to 6.1 target band and a marker at the latest reading, and nutrient-need bars (soil page); a column chart of the last six harvested yields, latest in gold (crop page). They are drawn from the numbers already shown in text and tables, and are hidden from screen readers.
- **Rules kept**: all artwork is original SVG and CSS (no images, fonts or libraries added). Colours are fills only; text stays dark on light or white on green. Every control is still at least 44px. With "reduce motion" set, sway, drift, parallax, tilt and fill animations are all off; parallax and tilt are also off on touch screens. Percentages for rings and bars are display only, from `score.ts` results.
- Tests: the existing acceptance, a11y (axe, 44px, keyboard, 360px phone), band, guidance, how, language and print browser tests all pass unchanged.

## 8. Out of scope (from BRIEF.md)

Real accounts (registration, password reset, roles), shared records, evidence uploads (except the prototype photo cases and report files, sections 13.4 and 13.6), multi-plot reporting, integration with government systems, eligibility decisions and subsidy payments.

Each of these would add a server, a database and personal data. Adding any of them is a new ticket, and this page gets updated first.

**Prototype extension (9 December 2026).** The project owner approved a phased "soil health and crop tracking" prototype (section 13): crop record and yield comparison, then soil test advice, then photo reading with officer IPM advice. It stays a demo: one fictional plot, the demo officer sign-in, no real farmer details. Real accounts and real farmer records remain out of scope.

**Rule for new ideas:** a new idea is written into this file (the section it changes, or section 11 as an open question) **before** it becomes a ticket. A ticket names the section it implements. If an idea can't be placed in a section, it is not ready to be a ticket.

## 9. Quality gates

| Gate | Tool | When |
|---|---|---|
| Lint, type check, unit tests (including the demo script's promised scores), build | `npm run check` | Before every commit |
| BRIEF.md acceptance checks in a real browser, laptop and phone | `npm run test:e2e` (Playwright) | Every pull request, in CI |
| Review by a different AI model | Raw diff and brief, findings fixed or answered | Before merging |
| Accessibility: WCAG 2.2 A/AA rules, 44px targets, keyboard only | `e2e/a11y.spec.ts` (axe-core and Playwright) | Every pull request, in CI |
| Smoke test on the Vercel preview | `docs/SMOKE-TEST.md` | Before merging to `main` |

**Release path:** branch → pull request → CI and preview → review and smoke test → merge to `main` → Vercel production. Merging to `main` is the production button.

### 9.1 Phone and accessibility pass (ticket 7)

The automated part ran on 4 December 2026. `e2e/a11y.spec.ts` runs on every pull request at laptop and phone size:

- axe-core WCAG 2.0, 2.1 and 2.2 A/AA rules on sign-in (with and without the error), the score card (empty, every box ticked, "How the score works" open, BM) and the not-found page. No violations.
- Every visible button, link, input, panel summary and activity row is at least 44 x 44px, on sign-in, the score card and the not-found page. Fixed in this pass: Reset, Print summary and Sign out were 36px tall, and the EN / BM switch was 34px. On a 360px phone nothing scrolls sideways and the app bar stays within two rows.
- Keyboard only: Tab visits the activities in page order, then Reset, then Print summary; Space ticks and unticks; Enter opens and closes "How the score works" and works on Reset and the language switch; a failed sign-in moves focus to the error and the field is described by it. Every kind of control shows a solid focus outline at least 2px wide (fixed: the EN / BM focus outline on the dark app bar was 2.9:1, now light green; sign-in field borders were 1.8:1 against white, now above 3:1).
- Outdoor readability: grey (muted) text darkened from about 5.3:1 to about 7.3:1 contrast on the page background. Green accent text (subtotals, band, panel title) stays at about 5:1, which passes WCAG AA; it is bold or large, and the field-officer check will show whether it needs darkening.

Still needs a person (section 11): a field officer on a real phone, outdoors, and a screen reader listened to by ear (TalkBack or VoiceOver). The checklist is in `docs/SMOKE-TEST.md`.

**Finding for a later ticket (not built, rule in section 8):** on a phone the total score is at the top of the page, so when an officer ticks an activity lower down they cannot see the total change without scrolling up. A small sticky total bar on phones would fix it. Open question in section 11.

## 10. Definition of done (every change)

1. It does what the ticket or brief says, and you saw it work in the browser at laptop and phone size.
2. Automated tests cover the main path and at least one failure path.
3. `npm run check` passes.
4. No secrets in the code; data stays fictional.
5. A different model reviewed the diff, and every finding is fixed or answered.
6. It is committed in small commits whose messages say why, on a branch, through a pull request.
7. The smoke test passes on the Vercel preview before merging.
8. `ARCHITECTURE.md` still matches the code (update it in the same pull request if the change moved anything).

## 11. Open questions

- Confirm the activity points **and the rating band thresholds** with the pilot team, then set `DEMO_DEFAULTS = false`.
- Check the Bahasa Melayu agricultural terms (including the band labels and guidance text) with the supervisor or an IADA officer.
- Run the phone and accessibility pass with a field officer: the automated part is done (section 9.1); still to do on a real phone, outdoors, with a screen reader by ear.
- Should phones get a sticky total bar, so the score stays in view while ticking lower activities? (finding from section 9.1)
- ~~What will the Neon database store first?~~ Crop seasons for the fictional demo plot (section 13.2).
- The low, medium and high limits for soil P and K in `src/data/soil.ts` are **placeholders**. The lime and fertiliser rates come from DOA's Rice Check Padi 2022 (read from the online PDF). An officer should confirm both, then set `SOIL_RATES_DRAFT = false` (section 13.3).
- The 10% margin for "followed the recommended rate" (`RATE_TOLERANCE_PCT`) and the carbon factors in `src/data/agronomy.ts` need the pilot team's agreement (section 14).
- Days from sowing to harvest per variety are draft values; check them against MARDI variety sheets, then set `VARIETY_DAYS_DRAFT = false` (section 13.1).

## 12. Agreed tickets (build order)

Each ticket is a GitHub Issue (listed with links in `docs/TICKETS.md`), names the section it implements, and uses the definition of done in section 10 (including item 8). One ticket, one pull request.

| # | Ticket | Implements | Notes |
|---|---|---|---|
| 1 | Rating band from total score | 5.1 | `ratingBand()` in `score.ts` with tests; labels never read like an eligibility decision |
| 2 | "How the score works" panel | 5.2 | Generated from config; EN + BM |
| 3 | Soil and burning guidance from the slide | 4.1 | Guidance text only; weights unchanged |
| 4 | Print/PDF summary via browser print | 7, 7.1 | Built 4 December 2026 at the project owner's request; no server code |
| 5 | Confirm activity points and bands with the pilot team, then `DEMO_DEFAULTS = false` | 4, 5.1, 11 | Needs the pilot team's answer |
| 6 | Bahasa Melayu terms reviewed by supervisor or IADA officer | 11 | Includes new band and guidance text |
| 7 | Phone and accessibility pass with a field officer | 3, 9, 9.1, 11 | Automated pass and fixes done 4 December 2026; field-officer session still to do. Findings become fixes or new tickets (rule in section 8) |
| 8 | README and demo script polish | 9, README, `docs/SMOKE-TEST.md`, `docs/DEMO-SCRIPT.md` | Done 4 December 2026; `src/lib/demo-script.test.ts` replays the script's scores through `score.ts` |
| 9 | Crop record and yield comparison (prototype phase 1) | 13 | Built 9 December 2026 at the project owner's request; fictional plot only |
| 10 | Soil test, fertiliser rate and liming advice (prototype phase 2) | 13.3 | Built 9 December 2026 with **placeholder** rates; needs the MARDI/DOA tables |
| 11 | Plant and root photo reading with officer IPM advice (prototype phase 3) | 13.4 | Built 9 December 2026; owner chose AI reading and will add the API key |
| 12 | Score card updates itself from the soil, photo and crop records; report files on soil and crop | 13.5, 13.6 | Built 28 December 2026 at the project owner's request |
| 13 | Season records on every tab, with results, a carbon estimate and automatic points | 14 | Built 28 December 2026 from the project owner's selection (items 1 to 16 and 25 to 28) |

## 13. Soil health and crop tracking prototype

Approved by the project owner on 9 December 2026 as a **prototype only**. Plan: [Soil health & crop tracking: phased plan](https://claude.ai/artifact/Pd3mMvNtcraDrF3nWNFcRu).

| Phase | What | Status |
|---|---|---|
| 1 | Crop record (sowing date, variety, expected harvest) and yield up or down against the previous season | Built (this section) |
| 2 | Soil test entry, fertiliser rate and liming (pengapuran) advice, rates flagged until MARDI/DOA tables are confirmed | Built with placeholder rates (13.3) |
| 3 | Plant and root photo reading by an AI model, confirmed by the officer with IPM advice | Built (13.4); AI reading switches on when `ANTHROPIC_API_KEY` is set |

### 13.1 Crop record (phase 1)

Page `/crop` ("Crop & yield" in the tab strip under the app bar). The signed-in demo officer records seasons for the fictional plot `SP-PLOT-B12`:

| Field | Rule |
|---|---|
| Season | Main season or off season, plus a year (2015 to 2035). One record per season and year; saving again replaces it |
| Sowing date (tarikh menabur) | A real date |
| Variety | From `src/data/crop.ts` (MR 219, MR 220 CL2, MR 263, MR 269, MR 284, MR 297, MR 315, Other) |
| Expected harvest | Filled in as sowing date + the variety's days to harvest; the officer can change it; must be after sowing |
| Yield (t/ha) | 0 to 15, two decimals; blank until harvested |

Yield comparison: `yieldChange()` in `src/lib/crop.ts` takes the two latest seasons (by sowing date) that have a yield and returns up, down or same, the difference in t/ha and the percentage. The page says it compares recorded yields only. Days to harvest are **draft** values (`VARIETY_DAYS_DRAFT`), shown with a note until checked against MARDI variety sheets.

Code: pure logic in `src/lib/crop.ts` (tested in `crop.test.ts`), config in `src/data/crop.ts`, Server Actions in `src/app/crop/actions.ts` (each checks the demo sign-in itself), page in `src/app/crop/page.tsx`, view in `src/components/CropRecord.tsx`. Every label is in EN and BM.

### 13.2 Storage

`src/lib/cropStore.ts` picks the store:

- `DATABASE_URL` set: Neon table `crop_seasons`, created on first use (`CREATE TABLE IF NOT EXISTS`, SQL in the same file). Columns: plot ID, season type, year, sowing date, variety, expected harvest, yield, timestamps; unique on (plot, season type, year).
- Not set (CI browser tests, a laptop without `.env`): an in-memory list, lost on restart. The page then shows a "Demo mode" note.

Only the fictional plot is stored; there are no names, IC numbers, phones or locations. Preview deployments use their own Neon branch (`preview`) so test entries never reach the production branch (section 6.1 rule).

Pages that read records call `officerPage()` (`src/lib/officerPage.ts`) first. It waits for a real visit with `connection()`, so prefetching a tab link never starts a database call that Next.js then cancels.

### 13.3 Soil test and fertiliser advice (phase 2)

Page `/soil` ("Soil test" tab). The officer types the results from a soil test report: sample date, laboratory (optional), pH, organic matter % (optional), available P (mg/kg) and exchangeable K (cmol/kg). The report itself can be attached (section 13.6); the app does not read numbers from it.

From the latest test, `soilAdvice()` in `src/lib/soil.ts` works out:

1. **pH status** against the slide's target 5.3 to 6.1.
2. **Liming (pengapuran):** ground magnesium limestone in t/ha by pH band (none at pH 5.0 or above), also shown as 50 kg bags per relong.
3. **Products:** the DOA schedule, in kg/ha, bags per ha and kg per relong. The extra MAP or MOP is left out when the soil test is already high in P or K; that rule is ours, not DOA's.
4. **Nutrients recommended:** the N, P2O5 and K2O those products supply, in kg/ha.
5. **Organic matter** in t/ha from the soil's CEC, when the fuller soil record has one (section 14).

Lime, organic matter, fertiliser amounts and days are from DOA's [Rice Check Padi 2022](https://www.doa.gov.my/doa/resources/aktiviti_sumber/sumber_awam/penerbitan/pakej_teknologi/padi/rice_check_padi_2022.pdf), Jadual 1, 2, 6 and 7. The low, medium and high limits for P and K are still **placeholders**, so `SOIL_RATES_DRAFT` stays true and the page keeps its "Draft rates" note. The Fertiliser tab shows the split by growth stage with dates.

Storage: `src/lib/soilStore.ts`, Neon table `soil_tests` (created on first use) or in memory, same rules as section 13.2.

### 13.4 Plant and root photos with officer IPM advice (phase 3)

Page `/photos` ("Plant photos" tab).

1. **New case:** 1 to 4 photos (whole plant, leaf close-up, roots, field), growth stage, optional note. The browser shrinks each photo to 1280 px JPEG before sending (Server Action body limit 4 MB in `next.config.ts`). Days after sowing come from the latest crop record (section 13.1).
2. **AI first reading** (`src/lib/photoAi.ts`): Claude Opus 5.5 (`PHOTO_MODEL` in `src/data/photo.ts`) returns JSON in a fixed schema: photo quality, summary, up to 4 likely problems (nutrient, pest, disease, water or soil, other) with likelihood and signs, and field checks, each in EN and BM. `parseReading()` rejects anything outside the schema. The system prompt forbids naming any pesticide product, active ingredient or dose; the farmer's note is passed as quoted data. Server-side refusal fallbacks are on (`fallbacks: "default"`). The page labels it "First reading (AI, not a diagnosis)".
3. **Officer review:** the officer writes the confirmed problem and the IPM advice (monitoring, cultural, biological, then chemical only above the threshold). The case shows "Reviewed by officer".

Without `ANTHROPIC_API_KEY` (CI, or before the key is added) cases are still saved, the page says the AI reading is off, and the officer writes the reading by hand.

**Key and cost:** create the key in the Anthropic Console with a monthly spend limit (e.g. US$20) and add it in Vercel as `ANTHROPIC_API_KEY` (Sensitive) for Preview and Production. A 4-photo case costs roughly US$0.03 at Opus 5.5 list prices ($4 / $20 per million input / output tokens).

Storage: `src/lib/photoStore.ts`, Neon table `photo_cases` (photos as base64 in `jsonb`, fine for a prototype; move to Vercel Blob before real use) or in memory. Only the fictional demo plot is stored, and the form asks for no people in photos.

### 13.5 Records that update the score card

Added 28 December 2026 at the project owner's request. Saving a record in another tab earns the matching activities by itself; removing it takes the points back. Weights and points are unchanged.

| Record | Counts when | Activities earned | Points |
|---|---|---|---:|
| Soil test (`/soil`) | Any soil test is saved for the plot | Complete a soil test (10), record pH and nutrient results (15), record the soil-based fertiliser recommendation (10; the app works it out from the test) | 35 |
| Crop & yield (`/crop`) | The score card's own season (`currentSeason` in `scorecard.ts`) has a yield; other seasons do not count | Record harvest yield | 10 |
| Plant health (`/photos`) | Any photo case is sent, reviewed or not | Field biodiversity observation | 5 |
| Fertiliser used (`/fertiliser`) | There is a soil test, and the season's nitrogen is within 10% of the recommended rate | Follow the recommended application rate | 15 |
| Straw (`/straw`) | Any straw record; the 15 points need a method other than burning | Recycle straw (15), record method and quantity (5) | 20 |
| Income (`/income`) | The season's income and costs are saved | Record farm income | 10 |
| Water quality (`/water`) | Any water-quality check this season | Water-quality observation | 5 |

All 100 points can now come from records. When a record shows the opposite (nitrogen off the rate, or burned straw), the activity is locked at 0 with the reason. An activity can still be ticked by hand when no record exists; once a record earns it, the box is ticked, locked and labelled "Automatic", with the date or yield it came from.

- The link is `record` on each activity in `scorecard.ts`. `earnedByRecords()` in `src/lib/recordScore.ts` turns the saved records into activity IDs, and `score.ts` still does all the maths.
- `src/app/page.tsx` reads the records on every visit. Each save or remove action also revalidates `/`, and a score card left open reads the records again when the officer comes back to it.
- Hand ticks live in `src/components/handTicks.ts`, so visiting the other tabs does not lose them. A reload does.
- If the records cannot be read, the page says so and scores hand ticks only.
- Soil tests and photo cases do not carry a season, so an old one still counts until it is removed. The date is shown beside the points.
- Browser tests that save records run last and one at a time (`records` project in `playwright.config.ts`), because they share the demo plot.

### 13.6 Report files

A soil test or crop season can carry one report file: PDF, JPEG, PNG or WebP, up to 3 MB. The browser shrinks photos first. The server checks the size and the file's first bytes (`src/lib/report.ts`), not its name. The app does **not** read numbers from the file, so the typed values are still required and a file alone earns no points.

Stored as base64 in nullable `report_name`, `report_mime` and `report_data` columns, added to the existing tables on first use (`ADD COLUMN IF NOT EXISTS`); fine for a prototype, move to Vercel Blob before real use. Lists load only the file name. `/report/<soil|crop>/<id>` sends the file as a download, to the signed-in officer only. Saving a season again without a file keeps the earlier one.

## 14. Season records

Added 28 December 2026. The project owner chose items 1 to 16 and 25 to 28 from the data list; items 17 to 24 are for later and are not built. Everything belongs to the one fictional plot and the score card's own season.

| Tab | Records | What it works out |
|---|---|---|
| Field (`/field`) | Field history, land preparation, seed and planting, the ten DOA Rice Checks (each "no" needs a corrective action) | Checks met, open actions, seed rate against DOA |
| Soil test (`/soil`) | CEC, organic carbon, total N, salinity; lime and organic matter applied | Organic matter to add |
| Fertiliser (`/fertiliser`) | Products applied, leaf colour chart, nitrogen check plot | Used against recommended, DOA schedule with dates, grain per kg N and P, extra grain per kg N |
| Water (`/water`) | Water level (field water tube), season totals, water quality | Irrigate or keep flooded, flowering and final-drain dates, dry spells, litres per kg, quality flags |
| Plant health (`/photos`) | Pest, disease and weed checks; pesticide use | – |
| Crop & yield (`/crop`) | Harvest and mill delivery | – |
| Straw & carbon (`/straw`) | Straw management | Greenhouse gas estimate, records a carbon project would ask for |
| Income (`/income`) | Sales, subsidies, costs | Net income, cost per tonne |

The score card's "This season at a glance" panel shows one figure and the number of records for each tab. It gives no points.

### 14.1 How it is built

- **One config:** `src/data/records.ts` lists every kind of record, its fields, limits, options and EN/BM labels. A new field is a change there only.
- **One form, one action, one table:** `RecordForms.tsx`, `src/app/records/actions.ts` (checks the sign-in itself) and `src/lib/recordStore.ts` (Neon table `field_records`, created on first use, or in memory). `parseRecord()` in `src/lib/records.ts` checks every value before it is stored.
- A **single** record is replaced when saved again (a partial unique index enforces it); a **log** keeps many entries.
- No field asks for a person's name, IC number, phone or location. "Applied by" on pesticide use is a type of operator.

### 14.2 Calculations

`src/lib/indicators.ts` holds pure functions; every factor is in `src/data/agronomy.ts` with its source. Main rules:

- Fertiliser is averaged over the whole plot. The score looks at nitrogen only; the page also names P or K that is short.
- A dry spell counts only when readings show water below the surface for 3 days or more, before the final drain.
- Flowering is estimated as 30 days before the expected harvest.

### 14.3 Greenhouse gas estimate

IPCC 2019 Refinement, Tier 1, Southeast Asia: methane = 1.22 kg/ha/day × water during the season × water before the season × organic matter × days, plus nitrous oxide from fertiliser N, carbon dioxide from urea, and straw burning. The saving against a field kept flooded has 15% taken off for uncertainty, as Gold Standard does for default factors. Missing records are replaced by a stated assumption (continuous flooding when there are no water levels).

It is **an estimate, not a measurement and not a carbon credit**, and the page says so. Credits need a registered project (for example Verra VM0051 or the Gold Standard rice methodology), baseline seasons, grouped farms and an independent verifier. The methane factors were checked against published summaries; the burning, urea and nitrous oxide defaults should be checked against the IPCC tables before anyone relies on them.
