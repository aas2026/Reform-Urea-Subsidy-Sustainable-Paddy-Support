import { expect, test } from "@playwright/test";
import { DEMO_SESSION_VALUE, SESSION_COOKIE } from "../src/lib/auth";
import { cardReady } from "./ready";

test("sign in page switches to Bahasa Melayu", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByRole("button", { name: "BM, Bahasa Melayu" }).click();
  await expect(page.getByRole("heading", { name: "Log masuk ke My Paddy Field" })).toBeVisible();
  await expect(page.getByLabel("Kata laluan")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "ms");
});

test("score card switches language, keeps ticks, and remembers the choice", async ({
  page,
  baseURL,
}) => {
  await page.context().addCookies([{ name: SESSION_COOKIE, value: DEMO_SESSION_VALUE, url: baseURL! }]);
  await page.goto("/");
  await cardReady(page);
  await page.getByLabel("Complete a soil test").check();

  await page.getByRole("button", { name: "BM, Bahasa Melayu" }).click();
  await expect(page.locator("legend").getByText("Kesihatan tanah", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Jalankan ujian tanah")).toBeChecked();
  await expect(page.getByTestId("total")).toHaveText("10 / 100");
  await expect(page.getByRole("button", { name: "Log keluar" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "ms");

  await page.reload();
  await expect(page.locator("legend").getByText("Kesihatan tanah", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "EN, English" }).click();
  await expect(page.locator("legend").getByText("Soil health", { exact: true })).toBeVisible();
});
