import { expect, test, type Page } from "@playwright/test";
import { DEMO_SESSION_VALUE, SESSION_COOKIE } from "../src/lib/auth";
import { cardReady } from "./ready";

// One test per row of the Acceptance Criteria table in BRIEF.md, run as the signed-in demo officer.
// Sign-in, sign-out and language tests are in auth.spec.ts and language.spec.ts.

const total = (page: Page) => page.getByTestId("total");
const soilHealth = (page: Page) => page.getByTestId("subtotal-soil-health");

test.beforeEach(async ({ page, baseURL }) => {
  await page.context().addCookies([{ name: SESSION_COOKIE, value: DEMO_SESSION_VALUE, url: baseURL! }]);
  await page.goto("/");
  await cardReady(page);
});

test("opens with the sample case, five categories and 0/100", async ({ page }) => {
  await expect(page.getByRole("heading", { name: "My Paddy Field" })).toBeVisible();
  await expect(page.getByText("Encik Ahmad bin Ismail (fictional)")).toBeVisible();
  await expect(page.getByText("SP-DEMO-0001")).toBeVisible();
  await expect(page.getByText("SP-PLOT-B12")).toBeVisible();
  await expect(page.getByText("Musim Utama 2026/2027")).toBeVisible();
  await expect(page.locator("fieldset")).toHaveCount(5);
  await expect(total(page)).toHaveText("0 / 100");
});

test("checking only the soil test earns 10", async ({ page }) => {
  await page.getByLabel("Complete a soil test").check();
  await expect(page.getByTestId("points-soil-test")).toHaveText("10 / 10 points");
  await expect(soilHealth(page)).toHaveText("10 / 25");
  await expect(total(page)).toHaveText("10 / 100");
});

test("checking both soil health activities gives 25/25 and 25/100", async ({ page }) => {
  await page.getByLabel("Complete a soil test").check();
  await page.getByLabel("Record soil pH and nutrient results").check();
  await expect(soilHealth(page)).toHaveText("25 / 25");
  await expect(total(page)).toHaveText("25 / 100");
});

test("unchecking an activity removes its points immediately", async ({ page }) => {
  await page.getByLabel("Complete a soil test").check();
  await page.getByLabel("Record soil pH and nutrient results").check();
  await page.getByLabel("Record soil pH and nutrient results").uncheck();
  await expect(soilHealth(page)).toHaveText("10 / 25");
  await expect(total(page)).toHaveText("10 / 100");
});

test("checking every activity reaches each maximum and 100/100", async ({ page }) => {
  const boxes = page.locator(".card").getByRole("checkbox");
  for (const box of await boxes.all()) await box.check();
  for (const [id, max] of [
    ["soil-health", 25],
    ["fertiliser", 25],
    ["straw", 20],
    ["outcomes", 20],
    ["environment", 10],
  ] as const) {
    await expect(page.getByTestId(`subtotal-${id}`)).toHaveText(`${max} / ${max}`);
  }
  await expect(total(page)).toHaveText("100 / 100");
});

test("reset and reload clear every selection", async ({ page }) => {
  await page.getByLabel("Complete a soil test").check();
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(total(page)).toHaveText("0 / 100");
  await expect(page.getByRole("checkbox", { checked: true })).toHaveCount(0);

  await page.getByLabel("Complete a soil test").check();
  await page.reload();
  await expect(total(page)).toHaveText("0 / 100");
  await expect(page.getByRole("checkbox", { checked: true })).toHaveCount(0);
});

test("fits the screen and every activity row is big enough to tap", async ({ page }) => {
  const overflows = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(overflows).toBe(false);
  for (const row of await page.locator(".card label").all()) {
    const box = await row.boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
  }
});

test("an unknown address shows a friendly not-found page", async ({ page }) => {
  const response = await page.goto("/no-such-page");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Go to the score card" })).toBeVisible();
});

test("the page loads without browser console errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (msg) => msg.type() === "error" && errors.push(msg.text()));
  await page.reload();
  await page.getByLabel("Complete a soil test").check();
  expect(errors).toEqual([]);
});
