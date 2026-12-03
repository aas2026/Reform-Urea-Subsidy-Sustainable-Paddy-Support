# Architecture: My Paddy Field score card

One page, one fictional case, no server and no database. See `BRIEF.md` for what and for whom.

## The system on one page

```
Browser (field officer)
  └─ / (home)  ──  ScoreCard client component
        ├─ reads   src/data/scorecard.ts   (typed config: farmer, categories, activities, points)
        └─ calls   src/lib/score.ts        (pure functions: subtotal, total, validate)

Vercel  ──  serves the page as a static file from its CDN (no server code runs)
GitHub  ──  keeps the code; pull requests run the checks in CI
```

| Brief says | Architecture answers |
|---|---|
| Show the sample case | Fictional farmer, plot and season in `scorecard.ts`, shown at the top of the page |
| Record completed activities | Checkboxes grouped by the five categories, points beside each |
| Update the score immediately | React state holds the selected IDs; `score.ts` turns them into subtotals and a total |
| Reset the demonstration | Reset clears the selection. Nothing is saved, so a reload also starts at 0 |

**What is not here, on purpose:** no sign-in, no database, no API routes, no uploads, no secrets and no environment variables. Selections live only in the browser tab. Adding any of these is a new ticket and changes this page first.

**Where things run:** everything runs in the browser. Nothing in the browser is a security control, which is fine here because the app stores nothing and decides nothing official. The score is a demo score, not an eligibility decision.

## Definition of done (every change)

1. It does what the ticket or brief says, and you saw it work in the browser (laptop and phone width).
2. Automated tests cover the main path and at least one failure path (`npm test`, `npm run test:e2e`).
3. `npm run check` passes: lint, type check, unit tests and production build.
4. No secrets in the code or the browser; data stays fictional.
5. A different model reviewed the diff, and every finding is fixed or answered.
6. It is committed in small commits whose messages say why, on a branch, through a pull request.
7. After the Vercel preview builds, the smoke test in `docs/SMOKE-TEST.md` passes before merging to `main`.
