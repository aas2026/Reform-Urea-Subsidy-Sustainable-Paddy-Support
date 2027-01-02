import { expect, test, type Page } from "@playwright/test";

test.describe.configure({ mode: "serial" });

// A tiny valid PNG (1x1 green pixel).
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

async function signIn(page: Page) {
  await page.goto("/sign-in");
  await page.getByLabel("Password").fill("demo1234");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/$/);
}

test("signed out, the photo page sends you to sign in", async ({ page }) => {
  await page.goto("/photos");
  await expect(page).toHaveURL(/\/sign-in$/);
});

test("send a photo case, then the officer writes IPM advice", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "saves to the shared demo plot; laptop only");
  await signIn(page);
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Plant health" }).click();
  await expect(page.getByRole("heading", { name: "Plant health", level: 1 })).toBeVisible();
  // CI has no API key, so the page says the AI reading is off.
  await expect(page.getByTestId("ai-off")).toBeVisible();

  await page.getByLabel(/^Photos/).setInputFiles([
    { name: "plant.png", mimeType: "image/png", buffer: PNG },
    { name: "roots.png", mimeType: "image/png", buffer: PNG },
  ]);
  await page.getByLabel("Growth stage").selectOption("panicle");
  await page.getByLabel("What did you notice? (optional)").fill("Yellow leaves near the bund");
  await page.getByRole("button", { name: "Send for reading" }).click();

  const card = page.locator("[data-testid^=case-]").first();
  await expect(card).toContainText("Waiting for officer");
  await expect(card).toContainText("Panicle initiation");
  await expect(card.getByTestId("ai-no-key")).toBeVisible();
  await expect(card.getByRole("img")).toHaveCount(2);

  await card.getByLabel("Confirmed problem").fill("Nitrogen deficiency");
  await card.getByLabel(/^IPM advice/).fill("Monitor weekly; apply the split N dose at panicle initiation.");
  await card.getByRole("button", { name: "Save review" }).click();
  await expect(card).toContainText("Reviewed by officer");

  await page.getByRole("button", { name: "BM, Bahasa Melayu" }).click();
  await expect(card).toContainText("Disemak oleh pegawai");
  await page.getByRole("button", { name: "EN, English" }).click();

  await card.getByRole("button", { name: /^Remove case/ }).click();
  await expect(page.getByTestId("photo-none")).toBeVisible();
});

test("on a phone the photo page fits the screen", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "phone only");
  await signIn(page);
  await page.goto("/photos");
  for (const lang of ["EN, English", "BM, Bahasa Melayu"]) {
    await page.getByRole("button", { name: lang }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
});
