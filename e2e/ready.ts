import { expect, type Page } from "@playwright/test";

/** The score card arrives just after the page opens (it reads the saved records first). Wait for all ten activities. */
export async function cardReady(page: Page) {
  await expect(page.getByRole("checkbox")).toHaveCount(10);
}
