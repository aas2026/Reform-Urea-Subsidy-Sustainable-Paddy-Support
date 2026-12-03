# Smoke test (about 5 minutes)

Run this on every Vercel preview before merging to `main`, and a shorter pass (checks 1, 3 and 5) right after production goes live. The automated version is `E2E_BASE_URL=<preview url> npm run test:e2e`; still do it by hand once, on a real phone.

| # | Check | Pass looks like |
|---|---|---|
| 1 | The URL loads | Opens over https:// on a phone (include one iPhone, since the automated tests use Chrome only) and a laptop; farmer, plot and season visible; score 0 / 100 |
| 2 | One activity | Tick "Complete a soil test": it shows 10 / 10, Soil health 10 / 25, total 10 / 100 |
| 3 | The main job | Tick every activity: each category at its maximum, total 100 / 100 |
| 4 | Undo | Untick one activity: its points leave the subtotal and the total at once |
| 5 | Reset and reload | Reset returns 0 / 100; tick something, reload, and it is back to 0 / 100 |
| 6 | Not-found page | `/no-such-page` shows "Page not found" with a link back, no code on screen |
| 7 | No errors | Browser console (Cmd+Option+I or Ctrl+Shift+I) shows no red errors |

There is no sign-in, private page, payment or database in this MVP, so the book's sign-in, privacy and money checks do not apply. Add them back if any of those arrive.

## User acceptance test

Give one field officer (or a classmate playing one) this task without help: "This farmer did a soil test, recycled straw and recorded yield. Record that and tell me the score and where it came from." Note where they hesitate. Expected answer: 10 + 15 + 10 = 35 / 100.
