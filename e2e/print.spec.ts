import { expect, test } from "@playwright/test";
import { DEMO_SESSION_VALUE, SESSION_COOKIE } from "../src/lib/auth";
import { cardReady } from "./ready";

// ARCHITECTURE.md section 7: "Print summary" uses the browser's print window and an
// @media print stylesheet. No server code, nothing stored or sent.

test.beforeEach(async ({ page, baseURL }) => {
  await page.context().addCookies([{ name: SESSION_COOKIE, value: DEMO_SESSION_VALUE, url: baseURL! }]);
});

test("print summary is not on screen and the button opens the print window", async ({ page }) => {
  await page.addInitScript(() => {
    (window as unknown as { printCalls: number }).printCalls = 0;
    window.print = () => {
      (window as unknown as { printCalls: number }).printCalls++;
      window.dispatchEvent(new Event("beforeprint"));
    };
  });
  await page.goto("/");
  await cardReady(page);
  await expect(page.getByTestId("print-summary")).toHaveCount(0);

  const button = page.getByRole("button", { name: "Print summary" });
  await expect(button).toHaveAccessibleDescription(/Save as PDF/);
  await button.click();
  expect(await page.evaluate(() => (window as unknown as { printCalls: number }).printCalls)).toBe(1);
  await expect(page.getByTestId("print-summary")).toHaveCount(1);
  await expect(page.getByTestId("print-summary")).toBeHidden(); // never on screen

  // After the print window closes, the summary leaves the page again.
  await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
  await expect(page.getByTestId("print-summary")).toHaveCount(0);
});

test("printout shows the case, ticked activities, subtotals, total, band and notes", async ({ page }) => {
  await page.goto("/");
  await cardReady(page);
  await page.getByLabel("Complete a soil test").check();
  await page.getByLabel("Recycle paddy straw using an agreed method").check();
  await page.getByLabel("Record harvest yield in t/ha").check();

  await page.emulateMedia({ media: "print" });
  await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
  const summary = page.getByTestId("print-summary");
  await expect(summary).toBeVisible();
  // Only the summary prints: no app bar, checkboxes or buttons.
  await expect(page.locator(".appbar")).toBeHidden();
  await expect(page.getByRole("checkbox").first()).toBeHidden();
  await expect(page.getByRole("button", { name: "Reset" })).toBeHidden();

  await expect(summary).toContainText("Encik Ahmad bin Ismail (fictional)");
  await expect(summary).toContainText("SP-PLOT-B12");
  await expect(summary).toContainText("Musim Utama 2026/2027");
  await expect(page.getByTestId("print-row-soil-health")).toContainText("Complete a soil test (10)");
  await expect(page.getByTestId("print-row-soil-health")).toContainText("10 / 25");
  await expect(page.getByTestId("print-row-soil-health")).not.toContainText("Record soil pH");
  await expect(page.getByTestId("print-row-straw")).toContainText("15 / 20");
  await expect(page.getByTestId("print-row-outcomes")).toContainText("10 / 20");
  await expect(page.getByTestId("print-row-environment")).toContainText("None ticked");
  await expect(page.getByTestId("print-total")).toHaveText("35 / 100");
  await expect(page.getByTestId("print-band")).toHaveText("Getting started");
  await expect(summary).toContainText("Not an eligibility decision.");
  await expect(summary).toContainText("Demo score.");
  await expect(summary).toContainText(/Printed by Officer Demo \(FO-0001\) on \d{1,2} \w+ \d{4}\./);
});

test("printout follows the language and fits one A4 page", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "PDF output is Chromium only");
  await page.goto("/");
  await cardReady(page);
  for (const box of await page.getByRole("checkbox").all()) await box.check();
  await page.getByRole("button", { name: "BM, Bahasa Melayu" }).click();
  await page.emulateMedia({ media: "print" });
  await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
  await expect(page.getByTestId("print-summary")).toContainText("Ringkasan kad skor");
  await expect(page.getByTestId("print-summary")).toContainText("Jalankan ujian tanah (10)");
  await expect(page.getByTestId("print-total")).toHaveText("100 / 100");
  await expect(page.getByTestId("print-band")).toHaveText("Amalan kukuh");

  // Every activity ticked is the longest printout; it must still be one A4 page.
  // A4 content area: 180mm x 267mm (15mm margins), about 680 x 1009 CSS px.
  await page.setViewportSize({ width: 680, height: 1009 });
  const height = await page.getByTestId("print-summary").evaluate((el) => el.scrollHeight);
  expect(height).toBeLessThan(1009);
  await expect(page.getByTestId("print-summary")).toContainText(/Dicetak oleh Officer Demo \(FO-0001\) pada \d{1,2} \S+ \d{4}\./);
  const pdf = await page.pdf({ format: "A4", preferCSSPageSize: true });
  const pages = pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? [];
  expect(pages).toHaveLength(1);
});

test("explains when the browser cannot print", async ({ page }) => {
  await page.addInitScript(() => {
    // Some in-app browsers have no print window.
    (window as unknown as { print: unknown }).print = undefined;
  });
  await page.goto("/");
  await cardReady(page);
  await expect(page.getByTestId("print-alert")).toBeEmpty();
  await page.getByRole("button", { name: "Print summary" }).click();
  await expect(page.getByTestId("print-alert")).toHaveRole("alert");
  await expect(page.getByTestId("print-alert")).toHaveText(/Printing is not available in this browser/);
});
