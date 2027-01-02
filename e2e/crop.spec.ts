import { expect, test, type Page } from "@playwright/test";

// All crop records belong to one demo plot, so tests that save data run one at a time
// and only in the laptop project; the phone project checks the layout.
test.describe.configure({ mode: "serial" });

async function signIn(page: Page) {
  await page.goto("/sign-in");
  await page.getByLabel("Password").fill("demo1234");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/$/);
}

async function addSeason(page: Page, s: { type: string; year: string; sowing: string; variety: string; yieldTHa?: string }) {
  await page.getByLabel("Season", { exact: true }).selectOption({ label: s.type });
  await page.getByLabel("Year").selectOption(s.year);
  await page.getByLabel("Sowing date").fill(s.sowing);
  await page.getByLabel("Variety").selectOption(s.variety);
  await page.getByLabel("Yield (t/ha)").fill(s.yieldTHa ?? "");
  await page.getByRole("button", { name: "Save season" }).click();
  await expect(page.getByTestId("crop-table")).toContainText(`${s.type} ${s.year}`);
  await expect(page.getByRole("status")).toHaveText("Season saved.");
}

test("signed out, the crop page sends you to sign in", async ({ page }) => {
  await page.goto("/crop");
  await expect(page).toHaveURL(/\/sign-in$/);
});

test("record two seasons and see whether yield went up or down", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "saves to the shared demo plot; laptop only");
  const base = 2015;
  await signIn(page);
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Crop & yield" }).click();
  await expect(page.getByRole("heading", { name: "Crop record and yield" })).toBeVisible();

  // Expected harvest fills itself from sowing date and variety.
  await page.getByLabel("Sowing date").fill(`${base}-09-01`);
  await page.getByLabel("Variety").selectOption("MR297");
  await expect(page.getByLabel("Expected harvest date")).not.toHaveValue("");

  await addSeason(page, { type: "Main season", year: String(base), sowing: `${base}-09-01`, variety: "MR297", yieldTHa: "5.50" });
  await addSeason(page, { type: "Off season", year: String(base + 1), sowing: `${base + 1}-03-01`, variety: "MR269", yieldTHa: "6.30" });

  const table = page.getByTestId("crop-table");
  await expect(table).toContainText(`Main season ${base}`);
  await expect(table).toContainText(`Off season ${base + 1}`);

  const result = page.getByTestId("yield-change");
  await expect(result).toContainText("Yield went up");
  await expect(page.getByTestId("yield-detail")).toContainText("+0.80 t/ha (+14.5%)");

  // Bahasa Melayu.
  await page.getByRole("button", { name: "Bahasa Melayu" }).click();
  await expect(result).toContainText("Hasil naik");

  // Remove both again so the other project starts clean.
  await page.getByRole("button", { name: "English" }).click();
  await page.getByRole("button", { name: `Remove Off season ${base + 1}` }).click();
  await expect(table).not.toContainText(`Off season ${base + 1}`);
  await page.getByRole("button", { name: `Remove Main season ${base}` }).click();
  await expect(page.getByTestId("yield-change")).toContainText("Record the yield for at least two seasons");
});

test("a harvest date before sowing is refused with a clear message", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "laptop only");
  await signIn(page);
  await page.goto("/crop");
  // Until the page's script has loaded, typing can be lost or the form can
  // submit without it, which made this test fail now and then in CI. The page
  // fills the expected harvest date itself once it is live, so repeat the
  // first two fields until that happens.
  await expect(async () => {
    await page.getByLabel("Sowing date").fill("2017-09-01");
    await page.getByLabel("Variety").selectOption("MR219");
    await expect(page.getByLabel("Expected harvest date")).not.toHaveValue("", { timeout: 1000 });
  }).toPass();
  await page.getByLabel("Expected harvest date").fill("2017-08-01");
  await page.getByRole("button", { name: "Save season" }).click();
  await expect(page.getByTestId("crop-errors")).toContainText("must be after the sowing date");
});

test("on a phone the crop page fits the screen", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "phone only");
  await signIn(page);
  await page.goto("/crop");
  await expect(page.getByRole("heading", { name: "Crop record and yield" })).toBeVisible();
  for (const lang of ["EN, English", "BM, Bahasa Melayu"]) {
    await page.getByRole("button", { name: lang }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
  await expect(page.getByRole("button", { name: "Simpan musim" })).toBeVisible();
});
