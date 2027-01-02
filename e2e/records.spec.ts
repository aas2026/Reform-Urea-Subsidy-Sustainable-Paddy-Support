import { expect, test, type Page } from "@playwright/test";
import { DEMO_SESSION_VALUE, SESSION_COOKIE } from "../src/lib/auth";

// ARCHITECTURE.md section 13.5: records saved in the three tabs update the score card by themselves.
// These save to the shared demo plot, so playwright.config.ts runs them alone, after the others.
test.describe.configure({ mode: "serial" });

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);
const PDF = Buffer.from("%PDF-1.4\n%fictional soil report\n");

// Next.js keeps visited pages in the document, hidden, so look only at what the officer sees.
const seen = (page: Page, testId: string) => page.getByTestId(testId).filter({ visible: true });
const total = (page: Page) => seen(page, "total");
const tab = (page: Page, name: string) => page.getByRole("navigation", { name: "Main" }).getByRole("link", { name });

test.beforeEach(async ({ page, baseURL }, info) => {
  test.skip(info.project.name === "phone", "saves to the shared demo plot; laptop only");
  await page.context().addCookies([{ name: SESSION_COOKIE, value: DEMO_SESSION_VALUE, url: baseURL! }]);
});

async function fillSoil(page: Page) {
  await page.getByLabel("Sample date").fill("2026-11-20");
  await page.getByLabel("Soil pH", { exact: true }).fill("5.6");
  await page.getByLabel("Available P, mg/kg").fill("20");
  await page.getByLabel("Exchangeable K, cmol/kg").fill("0.2");
}

test("soil test, plant photos and yield each update the score, and removing them takes the points back", async ({ page }) => {
  await page.goto("/");
  await expect(total(page)).toHaveText("0 / 100");
  await expect(seen(page, "record-soil-test")).toContainText("Fills in by itself");
  // A hand tick must survive visits to every other tab.
  await page.getByLabel("Recycle paddy straw using an agreed method").check();
  await expect(total(page)).toHaveText("15 / 100");

  // Soil test with the lab report attached: +35.
  await tab(page, "Soil test").click();
  await fillSoil(page);
  await page.getByLabel("Report file (optional)").setInputFiles({ name: "lab report.pdf", mimeType: "application/pdf", buffer: PDF });
  await page.getByRole("button", { name: "Save and calculate" }).click();
  await expect(page.getByRole("status")).toHaveText("Soil test saved.");
  const link = page.getByRole("link", { name: "lab report.pdf" });
  const file = await page.request.get((await link.getAttribute("href"))!);
  expect(file.headers()["content-type"]).toBe("application/pdf");
  expect(await file.body()).toEqual(PDF);
  await page.getByRole("link", { name: "See the score card" }).click();
  await expect(total(page)).toHaveText("50 / 100");
  await expect(seen(page, "record-soil-test")).toHaveText("Automatic: soil test of 2026-11-20");
  await expect(page.getByLabel("Complete a soil test")).toBeDisabled();

  // Plant photos: +5.
  await tab(page, "Plant photos").click();
  await page.getByLabel(/^Photos/).setInputFiles([{ name: "plant.png", mimeType: "image/png", buffer: PNG }]);
  await page.getByRole("button", { name: "Send for reading" }).click();
  await expect(page.locator("[data-testid^=case-]")).toHaveCount(1);
  await tab(page, "Score card").click();
  await expect(total(page)).toHaveText("55 / 100");

  // An old season does not count; this season without a yield does not either; with a yield: +10.
  await tab(page, "Crop & yield").click();
  const save = async (year: string, yieldTHa: string) => {
    await page.getByLabel("Year").selectOption(year);
    await page.getByLabel("Sowing date").fill(`${year}-08-01`);
    await page.getByLabel("Variety").selectOption("MR297");
    await page.getByLabel("Yield (t/ha)").fill(yieldTHa);
    await page.getByRole("button", { name: "Save season" }).click();
    await expect(page.getByTestId("crop-table").getByRole("row", { name: new RegExp(`Main season ${year}`) })).toContainText(yieldTHa || "Not harvested");
  };
  await save("2025", "5.10");
  await save("2026", "");
  await tab(page, "Score card").click();
  await expect(seen(page, "points-yield")).toHaveText("0 / 10 points");
  await tab(page, "Crop & yield").click();
  await save("2026", "6.20");
  await tab(page, "Score card").click();
  await expect(total(page)).toHaveText("65 / 100");
  await expect(seen(page, "record-yield")).toHaveText("Automatic: 6.2 t/ha recorded this season");

  // Bahasa Melayu; Reset clears hand ticks only; a reload keeps the record points.
  await page.getByRole("button", { name: "BM, Bahasa Melayu" }).click();
  await expect(seen(page, "record-soil-test")).toHaveText("Automatik: ujian tanah 2026-11-20");
  await page.getByRole("button", { name: "EN, English" }).click();
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(total(page)).toHaveText("50 / 100");
  await page.reload();
  await expect(total(page)).toHaveText("50 / 100");

  // Removing each record takes its points away.
  await tab(page, "Soil test").click();
  await page.getByRole("button", { name: /^Remove soil test/ }).click();
  await expect(seen(page, "soil-none")).toBeVisible();
  await tab(page, "Score card").click();
  await expect(total(page)).toHaveText("15 / 100");
  await tab(page, "Plant photos").click();
  await page.getByRole("button", { name: /^Remove case/ }).click();
  await expect(seen(page, "photo-none")).toBeVisible();
  await tab(page, "Crop & yield").click();
  await page.getByRole("button", { name: "Remove Main season 2026" }).click();
  await expect(page.getByRole("button", { name: "Remove Main season 2026" })).toHaveCount(0);
  await page.getByRole("button", { name: "Remove Main season 2025" }).click();
  await expect(seen(page, "crop-none")).toBeVisible();
  await tab(page, "Score card").click();
  await expect(total(page)).toHaveText("0 / 100");
});

test("a score card left open updates when the officer comes back to it", async ({ page, context }) => {
  await page.goto("/");
  await expect(total(page)).toHaveText("0 / 100");
  const other = await context.newPage();
  await other.goto("/soil");
  await fillSoil(other);
  await other.getByRole("button", { name: "Save and calculate" }).click();
  await expect(other.getByRole("status")).toHaveText("Soil test saved.");
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(total(page)).toHaveText("35 / 100");
  await other.getByRole("button", { name: /^Remove soil test/ }).click();
  await expect(seen(other, "soil-none")).toBeVisible();
});

test("a file that is not really a report is refused and nothing is scored", async ({ page }) => {
  await page.goto("/soil");
  await fillSoil(page);
  await page.getByLabel("Report file (optional)").setInputFiles({ name: "x.pdf", mimeType: "application/pdf", buffer: Buffer.from("<html>") });
  await page.getByRole("button", { name: "Save and calculate" }).click();
  await expect(seen(page, "soil-errors")).toContainText("Report file");
  await page.goto("/");
  await expect(total(page)).toHaveText("0 / 100");
});

test("reports cannot be downloaded signed out", async ({ playwright, baseURL }) => {
  const anon = await playwright.request.newContext({ baseURL });
  expect((await anon.get("/report/soil/1")).status()).toBe(401);
  await anon.dispose();
});
