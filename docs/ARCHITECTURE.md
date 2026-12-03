# Architecture: My Paddy Field score card

**Capstone:** Reform Urea Subsidy: Sustainable Paddy Support at IADA Seberang Perak
**Status:** MVP draft, 3 December 2026 (updated: demo sign-in, English / Bahasa Melayu)
**Read with:** `BRIEF.md` (what the app does and for whom) and `AGENTS.md` (house rules)

## 1. Purpose in one sentence

A field officer signs in, ticks the sustainable-practice activities a farmer completed in one season, and sees, live, how each activity adds up to a transparent score out of 100, in English or Bahasa Melayu. This puts the slide's **Test → Recycle → Reward** pathway on one screen.

## 2. The system on one page

```
Browser (field officer, laptop or phone)
  /sign-in         SignInForm: demo officer email or staff ID + password
  /                AppBar (who is signed in, EN/BM switch, sign out) + ScoreCard
    ScoreCard      client component; keeps the ticked activity IDs in memory
      reads        src/data/scorecard.ts   typed config: sample case, 5 categories, 10 activities (EN + BM)
      calls        src/lib/score.ts        pure functions: subtotal, total, validate
  /anything-else   friendly "Page not found"
  Language         src/i18n: dictionary (EN + BM); choice saved in the browser (localStorage)

Vercel server (Singapore, sin1)
  src/proxy.ts     no session cookie: / redirects to /sign-in; signed in: /sign-in redirects to /
  src/app/actions.ts  signIn checks the demo account and sets an HttpOnly cookie; signOut deletes it
  src/lib/auth.ts  the one fictional officer account

GitHub   code and history; every pull request runs CI (lint, types, tests, build, browser tests)
   |
   v  builds each branch (preview) and main (production)
Vercel   serves the pages from its CDN; proxy and sign-in actions run in sin1
```

There is **no database and no outside service**. The only server code is the demo sign-in: a redirect check and two small actions. The pages themselves are pre-rendered at build time.

## 3. From brief to architecture

| BRIEF.md says | How the architecture answers it |
|---|---|
| Show the sample farmer, plot ID and season | A fictional `farmer` object in `scorecard.ts`, shown at the top of the page |
| Group checkboxes under the five categories, with points beside each | One `<fieldset>` per category, one labelled checkbox per activity, showing earned / available points |
| Update the score immediately | React state holds the set of ticked IDs. Each render calls `score.ts` for every subtotal and the total |
| Unchecking removes its points | The score is always recalculated from the current selection. Nothing is added or subtracted step by step |
| Reset clears everything; reload starts at 0 | Reset empties the set. Nothing is saved, so a reload also returns 0/100 |
| Readable on a phone | One-column layout below 480px; rows at least 44px tall; tested at phone size |
| *Added after the brief:* officers sign in | Demo sign-in with one fictional account; no database (section 6) |
| *Added after the brief:* Bahasa Melayu | Every label in EN and BM; switch on sign-in and in the app bar; ticks stay when switching |

## 4. Data model

The whole score card is one typed configuration file, `src/data/scorecard.ts`.

```ts
type Activity = { id: string; label: string; points: number };
type Category = { id: string; name: string; weight: number; activities: Activity[] };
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

## 5. Scoring

```
activity earned   = points if ticked, else 0
category subtotal = sum of earned points in the category
overall score     = sum of the five subtotals (0 to 100)
```

`src/lib/score.ts` holds this logic as small pure functions. They take the config and the ticked IDs, and return numbers. They never touch the page. That keeps the maths in one place, easy to test and easy to explain to a reviewer.

The result is a **demo score of activity completion**. It is not an eligibility decision. The page says so in a banner until the pilot team confirms the points (`DEMO_DEFAULTS` flag).

## 6. Where things run, and why it is safe

| Part | Runs in | Holds |
|---|---|---|
| Page, checklist, scoring | Visitor's browser | Ticked IDs, in memory only; language choice in localStorage |
| Sign-in check and redirects | Vercel server, Singapore (`sin1`) | Nothing stored; reads and sets one cookie |
| Hosting | Vercel CDN (static files) | Built HTML, CSS, JS |
| Code and checks | GitHub and GitHub Actions | Source, tests, history |

Nothing in the browser is a security control. That is acceptable here because the app stores nothing, sends nothing and decides nothing official. There are no secrets or environment variables, and all data is fictional.

**About the demo sign-in.** The password is checked on the server, the error message never says which part was wrong, and the session cookie is `HttpOnly`, `Secure` in production and `SameSite=Lax`, so page scripts cannot read it. But the demo account is printed on the sign-in page and the cookie holds a fixed value, so this is a **demo gate, not a security control**. Real accounts would need a database, hashed and salted passwords, rate limits on sign-in, and signed sessions (Build With Me 3.6, 3.7, 4.4).

## 7. Key decisions

| Decision | Why | Trade-off |
|---|---|---|
| Next.js App Router with TypeScript, one client component | Brief requires it; types catch config mistakes early | Heavier than plain HTML for one page |
| Config file, not a database | Weights and points change rarely and must be reviewable in Git | Changing points needs a code change and redeploy |
| Recalculate from the selection every time | Unticking can never leave stale points | None at this size |
| No persistence | Brief: selections reset on reload; avoids storing farmer data | An officer can't save a session |
| Demo sign-in, no database | Reviewers see the sign-in flow without storing anyone's details | Anyone who reads the page can sign in; not for real use |
| Language choice in the browser | No account settings to store it in | Each browser remembers its own choice |
| Server code pinned to Singapore (`sin1`, `vercel.json`) | Closest region to Perak | None |

## 8. Out of scope (from BRIEF.md)

Real accounts (registration, password reset, roles), shared records, evidence uploads, multi-plot reporting, integration with government systems, eligibility decisions and subsidy payments.

Each of these would add a server, a database and personal data. Adding any of them is a new ticket, and this page gets updated first.

## 9. Quality gates

| Gate | Tool | When |
|---|---|---|
| Lint, type check, unit tests, build | `npm run check` | Before every commit |
| BRIEF.md acceptance checks in a real browser, laptop and phone | `npm run test:e2e` (Playwright) | Every pull request, in CI |
| Review by a different AI model | Raw diff and brief, findings fixed or answered | Before merging |
| Smoke test on the Vercel preview | `docs/SMOKE-TEST.md` | Before merging to `main` |

**Release path:** branch → pull request → CI and preview → review and smoke test → merge to `main` → Vercel production. Merging to `main` is the production button.

## 10. Definition of done (every change)

1. It does what the ticket or brief says, and you saw it work in the browser at laptop and phone size.
2. Automated tests cover the main path and at least one failure path.
3. `npm run check` passes.
4. No secrets in the code; data stays fictional.
5. A different model reviewed the diff, and every finding is fixed or answered.
6. It is committed in small commits whose messages say why, on a branch, through a pull request.
7. The smoke test passes on the Vercel preview before merging.

## 11. Open questions

- Confirm the activity points with the pilot team, then set `DEMO_DEFAULTS = false`.
- Check the Bahasa Melayu agricultural terms with the supervisor or an IADA officer.
