import { expect, test } from "@playwright/test";
import { DEMO_SESSION_VALUE, SESSION_COOKIE } from "../src/lib/auth";
import { cardReady } from "./ready";

// ARCHITECTURE.md section 5.1: the rating band follows the total live, in EN and BM.

test.beforeEach(async ({ page, baseURL }) => {
  await page.context().addCookies([{ name: SESSION_COOKIE, value: DEMO_SESSION_VALUE, url: baseURL! }]);
  await page.goto("/");
  await cardReady(page);
});

test("rating band follows the total as activities are ticked", async ({ page }) => {
  const band = page.getByTestId("band");
  const total = page.getByTestId("total");
  await expect(band).toHaveText("Getting started");
  await expect(page.getByTestId("band-note")).toHaveText(
    "Describes farming practice only. Not an eligibility decision.",
  );

  for (const label of [
    "Complete a soil test",
    "Record soil pH and nutrient results",
    "Record the soil-based fertiliser recommendation",
    "Follow the recommended application rate",
  ]) {
    await page.getByLabel(label).check();
  }
  await expect(total).toHaveText("50 / 100");
  await expect(band).toHaveText("Developing practice");

  await page.getByLabel("Recycle paddy straw using an agreed method").check();
  await page.getByLabel("Record the recycling method and quantity").check();
  await expect(total).toHaveText("70 / 100");
  await expect(band).toHaveText("Good practice");

  for (const box of await page.getByRole("checkbox").all()) await box.check();
  await expect(total).toHaveText("100 / 100");
  await expect(band).toHaveText("Strong practice");

  await page.getByRole("button", { name: "BM, Bahasa Melayu" }).click();
  await expect(band).toHaveText("Amalan kukuh");
  await expect(page.getByTestId("band-note")).toHaveText(
    "Menggambarkan amalan pertanian sahaja. Bukan keputusan kelayakan.",
  );

  // Unticking drops the band again.
  await page.getByLabel("Jalankan ujian tanah").uncheck();
  await page.getByLabel("Rekod keputusan pH dan nutrien tanah").uncheck();
  await expect(total).toHaveText("75 / 100");
  await expect(band).toHaveText("Amalan baik");
});

test("reset returns the band to Getting started", async ({ page }) => {
  for (const box of await page.getByRole("checkbox").all()) await box.check();
  await expect(page.getByTestId("band")).toHaveText("Strong practice");
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(page.getByTestId("band")).toHaveText("Getting started");
});
