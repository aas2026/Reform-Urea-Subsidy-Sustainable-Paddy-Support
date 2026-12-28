# Demo script: My Paddy Field (about 6 minutes)

For the capstone presentation **Reform Urea Subsidy: Sustainable Paddy Support at IADA Seberang Perak**.
The demo walks the slide's **Test → Recycle → Reward** pathway on one screen.

`src/lib/demo-script.test.ts` replays every scoring step in the table below through `src/lib/score.ts`, so if the points or bands change, `npm test` fails until this script is updated.

## Before you present

- Open https://my-paddy-field.vercel.app in a private window. It should open "Sign in" with no Vercel login (Deployment Protection covers previews only, since 4 December 2026). If a Vercel login appears, fix it in Project Settings > Deployment Protection before presenting.
- On the presenting laptop, open the production URL and sign out so the demo starts at "Sign in".
- On your phone, sign in and tick two or three activities, ready for step 13.
- Remove every saved record in the other tabs (the score card's "This season at a glance" shows where some remain), so the score starts at 0. Saved records earn points by themselves (ARCHITECTURE.md section 13.5).
- Set the language to EN. Close other tabs. Zoom the browser to 125% so the back row can read it.
- Have a printer or "Save as PDF" ready for step 9.
- Backup if the network fails: the screenshots in `docs/screenshots/` and `docs/mockups/`, and the clickable prototype `public/prototype/index.html`, which opens from disk (offline it uses a system font).

## The script

"Say" is a suggestion; keep it short. "Screen shows" is what reviewers should see after the step. The total is shown as **total / 100** and then the practice band.

| # | Do | Say | Screen shows |
|---|---|---|---|
| 1 | Open the URL | "A field officer at IADA Seberang Perak opens My Paddy Field on a phone or laptop." | Sign-in page with the demo account printed on it |
| 2 | Press **BM**, then **EN** | "Every label is in Bahasa Melayu and English." | Sign-in page in BM, then back to EN |
| 3 | Sign in as `officer.demo@example.com` / `demo1234` | "This is a demo sign-in, not real security. Ticks are not stored." | Score card for the fictional farmer, plot SP-PLOT-B12, Musim Utama 2026/2027. **0 / 100** · Getting started |
| 4 | **Test.** Tick "Complete a soil test" and "Record soil pH and nutrient results" | "Soil health carries 25 points, from the slide. The guidance under it, pH 5.3 to 6.1, is shown but not scored." | Soil health 25 / 25. **25 / 100** · Getting started |
| 5 | Tick "Record the soil-based fertiliser recommendation" and "Follow the recommended application rate" | "Fertiliser follows the soil test, instead of a standard allocation. That is the core of the reform." | Fertiliser efficiency 25 / 25. **50 / 100** · Developing practice |
| 6 | **Recycle.** Tick "Recycle paddy straw using an agreed method" | "Straw is recycled, not burnt. No open burning is guidance; it neither adds nor removes points." | Straw recycling 15 / 20. **65 / 100** · Good practice |
| 7 | **Reward.** Tick "Record harvest yield in t/ha" and "Record the recycling method and quantity" | "Recording yield shows whether income is protected. At 80 the farmer reaches Strong practice." | **80 / 100** · Strong practice |
| 8 | Untick "Record the recycling method and quantity" | "Every point is traceable: untick, and it leaves the total at once. The slide's own example, 78.8, sits here in Good practice too." | **75 / 100** · Good practice |
| 9 | Open **How the score works** | "Reviewers can see every activity's points, the five weights and the band table. It is generated from the same config as the score, so it cannot drift." | Panel with points table (total 100) and band table. "Not an eligibility decision" |
| 10 | Press **Print summary**, show the preview, cancel | "The officer can hand over a one-page summary or save it as a PDF. Nothing is sent anywhere." | One A4 page: farmer, ticked activities, subtotals, demo note. **75 / 100** · Good practice |
| 11 | Press **BM** | "Switching language keeps the ticks." | Every label in BM, still **75 / 100** · Amalan baik |
| 12 | Press **Set semula** (Reset), then **EN** | "Reset clears the card for the next farmer." | **0 / 100** · Getting started |
| 13 | Show the same page on your phone | "It works on the phone an officer carries in the field." | Your phone's score card: one column, large tap targets |

## Close (30 seconds)

- The score is **activity completion**, not an eligibility decision, and not a measure of yield or income values.
- Category weights come from the capstone slide. Activity points and bands are **proposed demo defaults**, to be confirmed with the pilot team.
- Next steps: confirm points with the pilot team (#5), Bahasa Melayu review (#6), a field-officer session on a real phone (#7), then pilot records with real accounts as a separate, privacy-reviewed project.

## Likely questions

| Question | Short answer |
|---|---|
| Does a high score mean the farmer gets the subsidy? | No. It describes practice only. Eligibility and payments are outside the MVP (BRIEF.md scope). |
| Where do the numbers come from? | Weights from the slide; activity points and bands are demo defaults in one file, `src/data/scorecard.ts`, checked by tests to add to 100. |
| Why isn't open burning a minus score? | Penalties would change the agreed 100-point weights. It is shown as guidance until the pilot team decides. |
| Is any farmer data stored? | Hand ticks live in the browser and vanish on reload. The other tabs store records for the fictional sample plot only, with no names or contact details; those records earn their points on the score card by themselves. |
| Can it run offline in the field? | Not yet. It needs a connection to open and to sign in or out. Offline use is future work. |
| How do you know it works? | Every change runs unit tests, browser tests at laptop and phone size, and accessibility checks before it can be merged. |
