import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { DEMO_SESSION_VALUE, SESSION_COOKIE } from "../src/lib/auth";

// ARCHITECTURE.md sections 3, 9 and 11: the phone and accessibility pass.
// Automated part: WCAG 2.2 A/AA rules (axe-core), 44px touch targets, keyboard only.
// The field-officer part (real phone, outdoors, screen reader by ear) is in docs/SMOKE-TEST.md.

async function signIn(page: Page, baseURL: string) {
  await page.context().addCookies([{ name: SESSION_COOKIE, value: DEMO_SESSION_VALUE, url: baseURL }]);
}

async function expectNoAxeViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  const summary = violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
  expect(summary).toEqual([]);
}

test("sign-in page and its error pass WCAG A/AA checks in EN and BM", async ({ page }) => {
  await page.goto("/sign-in");
  await expectNoAxeViolations(page);
  await page.getByLabel("Password").fill("wrong");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "don't match" })).toBeVisible();
  await expectNoAxeViolations(page);
  await page.getByRole("button", { name: "BM, Bahasa Melayu" }).click();
  await expectNoAxeViolations(page);
});

test("score card passes WCAG A/AA checks empty, full, with the panel open, and in BM", async ({ page, baseURL }) => {
  await signIn(page, baseURL!);
  await page.goto("/");
  await expectNoAxeViolations(page);
  for (const box of await page.getByRole("checkbox").all()) await box.check();
  await page.getByText("How the score works").click();
  await expectNoAxeViolations(page);
  await page.getByRole("button", { name: "BM, Bahasa Melayu" }).click();
  await expectNoAxeViolations(page);
});

test("not-found page passes WCAG A/AA checks", async ({ page }) => {
  await page.goto("/no-such-page");
  await expectNoAxeViolations(page);
});

for (const path of ["/sign-in", "/"]) {
  test(`every control on ${path} is at least 44px tall and wide`, async ({ page, baseURL }) => {
    await signIn(page, baseURL!);
    if (path === "/sign-in") await page.context().clearCookies();
    await page.goto(path);
    const controls = page.locator("button, a[href], input:not([type=checkbox]), summary, .card label");
    const small: string[] = [];
    for (const el of await controls.all()) {
      if (!(await el.isVisible())) continue;
      const box = (await el.boundingBox())!;
      if (box.height < 44 || box.width < 44) {
        small.push(`${(await el.textContent())?.trim() || (await el.getAttribute("name"))}: ${Math.round(box.width)}x${Math.round(box.height)}`);
      }
    }
    expect(small).toEqual([]);
  });
}

test("keyboard only: tick, untick, open the panel, reset and switch language", async ({ page, baseURL }) => {
  await signIn(page, baseURL!);
  await page.goto("/");
  const total = page.getByTestId("total");

  // Tab from the top reaches the first activity, Space ticks and unticks it.
  let guard = 0;
  while (!(await page.getByLabel("Complete a soil test").evaluate((el) => el === document.activeElement))) {
    await page.keyboard.press("Tab");
    if (++guard > 20) throw new Error("Tab never reached the first activity");
  }
  // The focused control shows a visible outline.
  const outline = await page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle);
  expect(outline).not.toBe("none");
  await page.keyboard.press("Space");
  await expect(total).toHaveText("10 / 100");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Space");
  await expect(total).toHaveText("25 / 100");
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Space");
  await expect(total).toHaveText("15 / 100");

  // Every other control is reachable with Tab, in page order, ending at Print summary.
  const reached: string[] = [];
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press("Tab");
    const name = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement;
      return el.tagName === "INPUT" ? "checkbox" : el.textContent?.trim() ?? "";
    });
    reached.push(name);
    if (name === "Print summary") break;
  }
  expect(reached.filter((n) => n === "checkbox")).toHaveLength(9);
  expect(reached).toEqual(expect.arrayContaining(["Reset", "Print summary"]));

  // Enter on Reset clears everything.
  await page.getByRole("button", { name: "Reset" }).focus();
  await page.keyboard.press("Enter");
  await expect(total).toHaveText("0 / 100");

  // The language switch works from the keyboard too.
  await page.getByRole("button", { name: "BM, Bahasa Melayu" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Set semula" })).toBeVisible();
});

test("a failed sign-in moves focus to the error and describes the field", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("Password").fill("wrong");
  await page.getByRole("button", { name: "Sign in" }).click();
  const error = page.locator("#sign-in-error");
  await expect(error).toBeFocused();
  await expect(page.getByLabel("Email or staff ID")).toHaveAccessibleDescription(/don't match/);
});
