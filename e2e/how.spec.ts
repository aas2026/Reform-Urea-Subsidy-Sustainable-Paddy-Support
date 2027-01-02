import { expect, test } from "@playwright/test";
import { DEMO_SESSION_VALUE, SESSION_COOKIE } from "../src/lib/auth";
import { cardReady } from "./ready";

// ARCHITECTURE.md section 5.2: the "How the score works" panel, in EN and BM.

test.beforeEach(async ({ page, baseURL }) => {
  await page.context().addCookies([{ name: SESSION_COOKIE, value: DEMO_SESSION_VALUE, url: baseURL! }]);
  await page.goto("/");
  await cardReady(page);
});

test("panel is closed at first and opens to explain the score", async ({ page }) => {
  const panel = page.getByTestId("how-score-works");
  const points = page.getByTestId("how-points");
  await expect(panel).not.toHaveAttribute("open");
  await expect(points).toBeHidden();

  await page.locator("details.how summary").click();
  await expect(points).toBeVisible();
  await expect(panel).toContainText("out of 100");
  await expect(points.getByRole("row", { name: "Complete a soil test 10" })).toBeVisible();
  await expect(page.getByTestId("how-weight-soil-health")).toHaveText("25");
  await expect(page.getByTestId("how-weight-environment")).toHaveText("10");
  await expect(page.getByTestId("how-max")).toHaveText("100");

  const bands = page.getByTestId("how-bands");
  await expect(bands.getByRole("row", { name: "80 to 100 Strong practice" })).toBeVisible();
  await expect(bands.getByRole("row", { name: "0 to 39 Getting started" })).toBeVisible();
  await expect(panel).toContainText("not an eligibility decision");
});

test("panel does not change the score and keeps working after ticks", async ({ page }) => {
  await page.locator("details.how summary").click();
  await page.getByLabel("Complete a soil test").check();
  await expect(page.getByTestId("total")).toHaveText("10 / 100");
  // The panel shows the points on offer, not what is ticked.
  await expect(page.getByTestId("how-weight-soil-health")).toHaveText("25");
  await page.locator("details.how summary").click();
  await expect(page.getByTestId("how-points")).toBeHidden();
  await expect(page.getByTestId("total")).toHaveText("10 / 100");
});

test("panel switches to Bahasa Melayu", async ({ page }) => {
  await page.getByRole("button", { name: "BM, Bahasa Melayu" }).click();
  await page.locator("details.how summary", { hasText: "Cara skor dikira" }).click();
  const bands = page.getByTestId("how-bands");
  await expect(bands.getByRole("row", { name: "80 hingga 100 Amalan kukuh" })).toBeVisible();
  await expect(page.getByTestId("how-score-works")).toContainText("daripada 100");
  await expect(page.getByTestId("how-score-works")).toContainText("bukan keputusan kelayakan");
  await expect(page.getByTestId("how-score-works")).not.toContainText("How the score works");
});
