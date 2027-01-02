# Smoke test (about 5 minutes)

Run this on every Vercel preview before merging to `main`, and a shorter pass (checks 1, 3 and 5) right after production goes live. The automated version is `E2E_BASE_URL=<preview url> npm run test:e2e`; still do it by hand once, on a real phone.

| # | Check | Pass looks like |
|---|---|---|
| 1 | The URL loads | Opens over https:// on a phone (include one iPhone, since the automated tests use Chrome only) and a laptop; farmer, plot and season visible; score 0 / 100 |
| 1a | Sign in | Signed out, the URL opens "Sign in". A wrong password shows the plain error. `officer.demo@example.com` / `demo1234` opens the score card with "Officer Demo (FO-0001)" in the top bar |
| 1b | Language | BM switches every label to Bahasa Melayu and keeps your ticks; reload keeps BM; EN switches back |
| 2 | One activity | Tick "Complete a soil test": it shows 10 / 10, Soil health 10 / 25, total 10 / 100 |
| 2a | Guidance | Soil health shows "Guidance (not scored): Target soil pH 5.3 to 6.1…" and Straw recycling shows "No open burning…"; neither has a checkbox |
| 3 | The main job | Tick every activity: each category at its maximum, total 100 / 100, band "Strong practice" with "Not an eligibility decision" beside it |
| 3a | Band edges | Tick everything except "Record the recycling method and quantity" (95), then untick "Record farm income for the season" (85) and "Record harvest yield in t/ha" (75): "Good practice". Tick only Soil health, Fertiliser efficiency and "Recycle paddy straw using an agreed method": 65, "Good practice"; untick the straw activity: 50, "Developing practice"; untick fertiliser: 25, "Getting started". The exact edges (79/80, 59/60, 39/40) are covered by `npm test` |
| 3b | How the score works | The panel opens and closes; its points table totals 100 and its band table matches 3a |
| 4 | Undo | Untick one activity: its points leave the subtotal and the total at once |
| 5 | Reset and reload | With no saved records, Reset returns 0 / 100; tick something, reload, and it is back to 0 / 100 |
| 5a | Print summary | Tick a few activities and press "Print summary": the print preview shows one A4 page with the farmer, ticked activities, subtotals, total, band and demo note, and no buttons. "Save as PDF" works. Cancel returns to the card with your ticks |
| 5b | Automatic score | Save a soil test with a PDF attached: the score card gains 35 with "Automatic" under three activities. Send a plant photo: +5. Save Main season 2026 with a yield: +10. The PDF downloads from the soil page. Remove the three records: the points go |
| 5c | Season records | With a soil test saved, record 120 kg of urea on the Fertiliser tab: the score card shows "Follow the recommended application rate" locked at 0 with the percentage. Record burned straw: 5 points and no recycling points; change it to "Worked into the soil": 20. The Straw & carbon tab says the figure is an estimate, not a credit. Remove the records |
| 6 | Not-found page | `/no-such-page` shows "Page not found" with a link back, no code on screen |
| 6a | Sign out | Sign out returns to "Sign in"; opening the URL again stays on "Sign in" |
| 7 | No errors | Browser console (Cmd+Option+I or Ctrl+Shift+I) shows no red errors |

There is no payment in this MVP, the database holds only the fictional demo plot, and the only account is the fictional demo officer, so the book's money and other-customer privacy checks do not apply.

## User acceptance test

Give one field officer (or a classmate playing one) this task without help: "This farmer did a soil test, recycled straw and recorded yield. Record that and tell me the score and where it came from." Note where they hesitate. Expected answer: 10 + 15 + 10 = 35 / 100, band "Getting started", and they find the "How the score works" panel to explain where it came from. Then ask them to print or save a PDF of it.

## Field officer accessibility check (ticket 7, about 10 minutes)

The automated checks (`e2e/a11y.spec.ts`) cover WCAG rules, 44px targets and keyboard use. These need a person:

| # | Check | Pass looks like |
|---|---|---|
| A1 | Real phone, outdoors in daylight | The officer can read every label and the total without shading the screen |
| A2 | One thumb | Every checkbox row, Reset, Print summary, Sign out and EN / BM can be tapped first time |
| A3 | Screen reader (TalkBack on Android or VoiceOver on iPhone) | Each activity is read with its points; the total and band are read after each tick; guidance is read with its category |
| A4 | Zoom to 200% | Nothing is cut off and no sideways scrolling |
| A5 | BM | Repeat A1 to A3 in Bahasa Melayu |

Write down where the officer hesitates. Small fixes go in a pull request; bigger ones go into `docs/ARCHITECTURE.md` first (section 8 rule).
