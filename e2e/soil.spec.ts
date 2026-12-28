import { expect, test, type Page } from "@playwright/test";

// All soil tests belong to one demo plot, so tests that save data run only in the laptop project.
test.describe.configure({ mode: "serial" });

async function signIn(page: Page) {
  await page.goto("/sign-in");
  await page.getByLabel("Password").fill("demo1234");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/$/);
}

test("signed out, the soil page sends you to sign in", async ({ page }) => {
  await page.goto("/soil");
  await expect(page).toHaveURL(/\/sign-in$/);
});

test("an acid soil test gets liming and a fertiliser plan, marked as draft", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "saves to the shared demo plot; laptop only");
  await signIn(page);
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Soil test" }).click();
  await expect(page.getByRole("heading", { name: "Soil test and fertiliser advice", level: 1 })).toBeVisible();
  await expect(page.getByTestId("soil-draft")).toContainText("Draft rates");

  await page.getByLabel("Sample date").fill("2026-11-20");
  await page.getByLabel("Soil pH", { exact: true }).fill("4.8");
  await page.getByLabel("Available P, mg/kg").fill("10");
  await page.getByLabel("Exchangeable K, cmol/kg").fill("0.5");
  await page.getByRole("button", { name: "Save and calculate" }).click();

  await expect(page.getByTestId("soil-ph")).toContainText("pH 4.8 is below the target of 5.3 to 6.1");
  await expect(page.getByTestId("soil-lime")).toContainText("Liming (pengapuran) recommended");
  await expect(page.getByTestId("soil-need")).toContainText("low");
  await expect(page.getByTestId("soil-products")).toContainText("Urea (46% N)");

  await page.getByRole("button", { name: "BM, Bahasa Melayu" }).click();
  await expect(page.getByTestId("soil-lime")).toContainText("Pengapuran disyorkan");
  await expect(page.getByTestId("soil-draft")).toContainText("Kadar draf");
  await page.getByRole("button", { name: "EN, English" }).click();

  // A newer test with pH in the target needs no lime.
  await page.getByLabel("Sample date").fill("2026-12-01");
  await page.getByLabel("Soil pH", { exact: true }).fill("5.6");
  await page.getByLabel("Available P, mg/kg").fill("40");
  await page.getByLabel("Exchangeable K, cmol/kg").fill("0.3");
  await page.getByRole("button", { name: "Save and calculate" }).click();
  await expect(page.getByTestId("soil-lime")).toHaveText("No liming needed.");

  // Clean up for later runs.
  await page.getByRole("button", { name: "Remove soil test of 2026-12-01" }).click();
  await expect(page.getByTestId("soil-lime")).toContainText("Liming (pengapuran) recommended");
  await page.getByRole("button", { name: "Remove soil test of 2026-11-20" }).click();
  await expect(page.getByTestId("soil-none")).toBeVisible();
});

test("an impossible pH is refused", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "laptop only");
  await signIn(page);
  await page.goto("/soil");
  await page.getByLabel("Sample date").fill("2026-11-20");
  // Bypass the browser's own range check to test the server's.
  await page.getByLabel("Soil pH", { exact: true }).evaluate((el: HTMLInputElement) => el.removeAttribute("max"));
  await page.getByLabel("Soil pH", { exact: true }).fill("12");
  await page.getByLabel("Available P, mg/kg").fill("10");
  await page.getByLabel("Exchangeable K, cmol/kg").fill("0.5");
  await page.getByRole("button", { name: "Save and calculate" }).click();
  await expect(page.getByTestId("soil-errors")).toContainText("Soil pH");
});

test("on a phone the soil page fits the screen", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "phone only");
  await signIn(page);
  await page.goto("/soil");
  for (const lang of ["EN, English", "BM, Bahasa Melayu"]) {
    await page.getByRole("button", { name: lang }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
});
