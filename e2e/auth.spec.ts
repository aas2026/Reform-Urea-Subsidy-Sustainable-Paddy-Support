import { expect, test } from "@playwright/test";

test("signed out, the score card sends you to sign in", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/sign-in$/);
  await expect(page.getByRole("heading", { name: "Sign in to My Paddy Field" })).toBeVisible();
});

test("a wrong password shows a plain error and stays on sign in", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("Password").fill("not-the-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.locator("#sign-in-error")).toHaveText(
    "That email and password don't match. Check them and try again.",
  );
  await expect(page).toHaveURL(/\/sign-in$/);
  // What was typed is kept, and no session cookie was set.
  await expect(page.getByLabel("Email or staff ID")).toHaveValue("officer.demo@example.com");
  const cookies = await page.context().cookies();
  expect(cookies.find((c) => c.name === "mpf_session")).toBeUndefined();
});

test("the demo officer signs in, sees the score card, and signs out", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("Email or staff ID").fill("officer.demo@example.com");
  await page.getByLabel("Password").fill("demo1234");
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByText("Officer Demo (FO-0001)")).toBeVisible();
  await expect(page.getByTestId("total")).toHaveText("0 / 100");

  // Signed in, the sign-in page sends you back to the score card.
  await page.goto("/sign-in");
  await expect(page).toHaveURL(/\/$/);

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
  await page.goto("/");
  await expect(page).toHaveURL(/\/sign-in$/);
});

test("the session cookie cannot be read by page scripts", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("Password").fill("demo1234");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/$/);
  expect(await page.evaluate(() => document.cookie)).not.toContain("mpf_session");
});
