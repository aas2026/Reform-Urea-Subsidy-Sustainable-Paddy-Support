import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { DEMO_SESSION_VALUE, SESSION_COOKIE } from "../src/lib/auth";
import { cardReady } from "./ready";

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
  await cardReady(page);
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

for (const path of ["/sign-in", "/", "/no-such-page"]) {
  test(`every control on ${path} is at least 44px tall and wide`, async ({ page, baseURL }) => {
    if (path !== "/sign-in") await signIn(page, baseURL!);
    await page.goto(path);
    if (path === "/") await cardReady(page);
    await page.evaluate(() => document.fonts.ready);
    // Checkboxes are measured by their whole row (the label is the tap target).
    const controls = page.locator(
      ":is(button, a[href], input, select, textarea, summary, [role=button], [tabindex]:not([tabindex='-1'])):not([type=checkbox]), .card label",
    );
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

test("on a small 360px phone nothing scrolls sideways and the app bar stays short", async ({ page, baseURL }) => {
  await signIn(page, baseURL!);
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto("/");
  await cardReady(page);
  for (const lang of ["EN, English", "BM, Bahasa Melayu"]) {
    await page.getByRole("button", { name: lang }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    const bar = (await page.locator(".appbar").boundingBox())!;
    // Two rows: the 44px controls, then one line of text (fonts differ by system, so allow some slack).
    expect(bar.height).toBeLessThanOrEqual(110);
  }
});

test("every kind of control shows a clear focus outline", async ({ page, baseURL }) => {
  await signIn(page, baseURL!);
  await page.goto("/");
  await cardReady(page);
  const targets = [
    page.getByRole("button", { name: "BM, Bahasa Melayu" }),
    page.getByRole("button", { name: "Sign out" }),
    page.locator(".how summary"),
    page.getByLabel("Complete a soil test"),
    page.getByRole("button", { name: "Reset" }),
    page.getByRole("button", { name: "Print summary" }),
  ];
  // Tab forward through the page (targets are in page order) so :focus-visible applies.
  for (const target of targets) {
    let guard = 0;
    while (!(await target.evaluate((el) => el === document.activeElement))) {
      await page.keyboard.press("Tab");
      if (++guard > 40) throw new Error("Tab never reached a control");
    }
    const style = await target.evaluate((el) => {
      const s = getComputedStyle(el);
      return { style: s.outlineStyle, width: parseFloat(s.outlineWidth) };
    });
    expect(style.style).toBe("solid");
    expect(style.width).toBeGreaterThanOrEqual(2);
  }
});

test("keyboard only: tick, untick, open the panel, reset and switch language", async ({ page, baseURL }) => {
  await signIn(page, baseURL!);
  await page.goto("/");
  await cardReady(page);
  const total = page.getByTestId("total");

  // Tab from the top reaches the first activity, Space ticks and unticks it.
  let guard = 0;
  while (!(await page.getByLabel("Complete a soil test").evaluate((el) => el === document.activeElement))) {
    await page.keyboard.press("Tab");
    if (++guard > 40) throw new Error("Tab never reached the first activity");
  }
  await page.keyboard.press("Space");
  await expect(total).toHaveText("10 / 100");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Space");
  await expect(total).toHaveText("25 / 100");
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Space");
  await expect(total).toHaveText("15 / 100");

  // From the first activity, Tab visits the other nine in page order, then Reset, then Print summary.
  const reached: string[] = [];
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press("Tab");
    const name = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement;
      return el.tagName === "INPUT" ? `checkbox:${el.closest("label")?.textContent}` : el.textContent?.trim() ?? "";
    });
    reached.push(name);
    if (name === "Print summary") break;
  }
  const order = await page.locator(".card label").allTextContents();
  expect(reached).toEqual([...order.slice(1).map((t) => `checkbox:${t}`), "Reset", "Print summary"]);

  // The "How the score works" panel opens and closes with Enter.
  const summary = page.locator(".how summary");
  await summary.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("details.how")).toHaveAttribute("open", "");
  await page.keyboard.press("Enter");
  await expect(page.locator("details.how")).not.toHaveAttribute("open", "");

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
