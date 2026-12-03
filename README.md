# My Paddy Field: Sustainable Paddy Score Card (MVP)

Capstone: **Reform Urea Subsidy: Sustainable Paddy Support at IADA Seberang Perak**

One-screen demo where a field officer records the activities a (fictional) farmer
completed on one sample plot in one season, and sees live category subtotals and a
total score out of 100.

See `BRIEF.md` for the full brief and acceptance criteria.

## Run it

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # scoring checks
npm run build   # production build (what Vercel runs)
```

## Changing weights and activity points

Everything lives in `src/data/scorecard.ts`:

- `categories[].weight` is the category weight from the capstone slide. The five must add to 100.
- `categories[].activities[].points` are the proposed demo activity points from BRIEF.md. In each
  category they must add to that category's weight.
- Set `DEMO_DEFAULTS = false` to hide the "demo score" banner once the pilot team confirms the points.

`npm test` fails if the weights don't add to 100 or a category's points don't match its weight.
It also checks that an empty checklist scores 0, each activity adds exactly its points, and a
complete checklist scores 100.

## Deploy on Vercel

Import the GitHub repository at https://vercel.com/new. Vercel detects Next.js; no settings
or environment variables are needed.

All farmer, plot and season data is fictional.
