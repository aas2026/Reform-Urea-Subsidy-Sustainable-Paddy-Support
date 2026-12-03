import { expect, test } from "@playwright/test";

test("the clickable prototype is served at /prototype without signing in", async ({ page }) => {
  await page.goto("/prototype");
  await expect(page).toHaveTitle("My Paddy Field prototype");
  await expect(page.getByRole("heading", { name: "Sign in to My Paddy Field" })).toBeVisible();
});
