# House rules for My Paddy Field

- Discuss the approach and wait for my OK before writing code.
- Read BRIEF.md first. Anything outside its Scope (real accounts, uploads, multi-plot, payments, government systems) stays out. Sign-in is demo-only: one fictional officer in `src/lib/auth.ts`, not stored in the database.
- Weights and points live only in `src/data/scorecard.ts`. Weights add to 100; each category's points add to its weight.
- Scores come only from `src/lib/score.ts`, a pure function of the selected activity IDs. No scoring maths in components.
- Every piece of on-screen text has English and Bahasa Melayu (`src/i18n/dictionary.ts`, `src/data/scorecard.ts`).
- All data is fictional. Never add a real farmer's name, IC number, phone or location.
- No secrets, API keys or `.env` files in the repo. The only secrets are the Neon connection strings, kept in Vercel environment variables and a local, git-ignored `.env` (see `.env.example` and `docs/ARCHITECTURE.md` section 6.1).
- `npm run check` passes before every commit. One idea per commit; the message says why.
- Work on a branch and open a pull request. Merging to `main` deploys production, so only I merge.

See `docs/ARCHITECTURE.md` for the plan and the definition of done.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
