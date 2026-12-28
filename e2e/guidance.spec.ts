import { expect, test } from "@playwright/test";
import { categories } from "../src/data/scorecard";
import { DEMO_SESSION_VALUE, SESSION_COOKIE } from "../src/lib/auth";
import { cardReady } from "./ready";

// ARCHITECTURE.md section 4.1: slide guidance is shown as text only, in EN and BM, and earns no points.

test.beforeEach(async ({ page, baseURL }) => {
  await page.context().addCookies([{ name: SESSION_COOKIE, value: DEMO_SESSION_VALUE, url: baseURL! }]);
  await page.goto("/");
  await cardReady(page);
});

test("soil and straw guidance show in English and Bahasa Melayu", async ({ page }) => {
  const soil = page.getByTestId("guidance-soil-health");
  const straw = page.getByTestId("guidance-straw");
  await expect(soil).toHaveText(
    "Guidance (not scored): Target soil pH 5.3 to 6.1 (slide baseline for IADA Seberang Perak).",
  );
  await expect(straw).toHaveText("Guidance (not scored): No open burning. Break down straw without burning.");
  await expect(page.getByTestId(/^guidance-/)).toHaveCount(2);

  // The category group is described by its guidance for screen readers.
  await expect(page.getByRole("group", { name: /Soil health/ })).toHaveAccessibleDescription(
    /Target soil pH 5\.3 to 6\.1/,
  );

  await page.getByRole("button", { name: "BM, Bahasa Melayu" }).click();
  await expect(soil).toHaveText(
    "Panduan (tiada markah): Sasaran pH tanah 5.3 hingga 6.1 (garis asas slaid bagi IADA Seberang Perak).",
  );
  await expect(straw).toHaveText("Panduan (tiada markah): Jangan bakar jerami secara terbuka. Uraikan jerami tanpa membakar.");
});

test("guidance has no checkbox and the score still tops out at 100", async ({ page }) => {
  const activityCount = categories.reduce((n, c) => n + c.activities.length, 0);
  for (const id of ["soil-health", "straw"]) {
    await expect(page.getByTestId(`guidance-${id}`).getByRole("checkbox")).toHaveCount(0);
  }
  await expect(page.getByRole("checkbox")).toHaveCount(activityCount);
  await expect(page.getByTestId("subtotal-soil-health")).toHaveText("0 / 25");
  await expect(page.getByTestId("subtotal-straw")).toHaveText("0 / 20");

  // Clicking the guidance text ticks nothing.
  await page.getByTestId("guidance-straw").click();
  await expect(page.getByTestId("total")).toHaveText("0 / 100");

  for (const box of await page.getByRole("checkbox").all()) await box.check();
  await expect(page.getByTestId("total")).toHaveText("100 / 100");
  await expect(page.getByTestId("subtotal-soil-health")).toHaveText("25 / 25");
  await expect(page.getByTestId("subtotal-straw")).toHaveText("20 / 20");
});
