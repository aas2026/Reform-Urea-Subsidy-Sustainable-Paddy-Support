import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { DEMO_SESSION_VALUE, SESSION_COOKIE } from "../src/lib/auth";

// ARCHITECTURE.md section 14: season records on every tab, what they add up to, and the score.
// These save to the shared demo plot, so playwright.config.ts runs them alone, after the others.
test.describe.configure({ mode: "serial" });

const TABS = ["/field", "/soil", "/fertiliser", "/water", "/photos", "/crop", "/straw", "/income"];
const seen = (page: Page, testId: string) => page.getByTestId(testId).filter({ visible: true });
const kind = (page: Page, id: string) => seen(page, `kind-${id}`);

test.beforeEach(async ({ page, baseURL }) => {
  await page.context().addCookies([{ name: SESSION_COOKIE, value: DEMO_SESSION_VALUE, url: baseURL! }]);
});

/** Opens a record's form, types the values by field id, and saves. */
async function save(page: Page, id: string, values: Record<string, string>, expectSaved = true) {
  const box = kind(page, id);
  const form = box.locator("details.record-form");
  if ((await form.getAttribute("open")) === null) await box.locator("summary").click();
  for (const [field, value] of Object.entries(values)) {
    const input = box.locator(`[name="${field}"]`);
    if (await input.evaluate((el) => el.tagName === "SELECT")) await input.selectOption(value);
    else await input.fill(value);
  }
  await box.getByRole("button", { name: "Save record" }).click();
  if (expectSaved) await expect(box.getByRole("status")).toHaveText("Record saved.");
}

async function expectNoAxeViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(violations.map((v) => `${page.url()} ${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
}

/** Removes every record on the open page. */
async function clear(page: Page) {
  const remove = page.locator(".record-kind").getByRole("button", { name: /^Remove/ }).filter({ visible: true });
  for (let n = await remove.count(); n > 0; n--) {
    await remove.first().click();
    await expect(remove).toHaveCount(n - 1);
  }
}

test("signed out, every record page sends you to sign in", async ({ page }) => {
  await page.context().clearCookies();
  for (const path of TABS) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/sign-in$/);
  }
});

test("every tab passes WCAG A/AA checks with its forms open, fits the screen and has 44px controls, in EN and BM", async ({ page }) => {
  test.setTimeout(120_000);
  for (const path of TABS) {
    await page.goto(path);
    await expect(page.locator(".record-kind").first()).toBeVisible();
    for (const lang of ["EN, English", "BM, Bahasa Melayu"]) {
      await page.getByRole("button", { name: lang }).click();
      await page.locator("details.record-form").evaluateAll((all) => all.forEach((d) => ((d as HTMLDetailsElement).open = true)));
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), path).toBe(true);
      await expectNoAxeViolations(page);
      const small = await page.locator(".record-kind :is(button, input:not([type=hidden]), select, summary), .appnav a").evaluateAll((els) =>
        els.filter((el) => el.getBoundingClientRect().height < 44).map((el) => el.outerHTML.slice(0, 80)));
      expect(small, path).toEqual([]);
    }
    // The current tab is slid into view in the tab strip.
    await expect(page.locator(".appnav [aria-current=page]")).toBeInViewport();
  }
});

test("a season recorded in every tab fills the score and the results, and mistakes are explained", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "saves to the shared demo plot; laptop only");
  test.setTimeout(180_000);

  await page.goto("/soil");
  await page.getByLabel("Sample date").fill("2026-06-10");
  await page.getByLabel("Soil pH", { exact: true }).fill("5.6");
  await page.getByLabel("Available P, mg/kg").fill("20");
  await page.getByLabel("Exchangeable K, cmol/kg").fill("0.3");
  await page.getByRole("button", { name: "Save and calculate" }).click();
  await expect(page.getByRole("status")).toHaveText("Soil test saved.");
  await save(page, "soil_extra", { date: "2026-06-10", cec: "12" });
  await expect(seen(page, "organic-matter")).toContainText("1–2 t/ha");

  await page.goto("/crop");
  await page.getByLabel("Sowing date").fill("2026-08-01");
  await page.getByLabel("Variety").selectOption("MR297");
  await page.getByLabel("Yield (t/ha)").fill("6.2");
  await page.getByRole("button", { name: "Save season" }).click();
  await expect(seen(page, "crop-table")).toContainText("6.20");
  await save(page, "harvest", { date: "2026-11-19", ripePct: "88", moisture: "22", hours: "6", deductionPct: "18" });

  // Rice Check: a "no" asks for a corrective action.
  await page.goto("/field");
  const answers = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`c${i + 1}`, i === 5 ? "no" : "yes"]));
  await save(page, "rice_check", { ...answers, c6_action: "Repair the outlet" });
  await expect(seen(page, "rice-passed")).toHaveText("9 of 10 checks met");
  await expect(seen(page, "field-insight")).toContainText("Water management: Repair the outlet");
  await save(page, "planting", { date: "2026-08-01", method: "direct", certified: "yes", seedRate: "160" });
  await expect(seen(page, "tile-seed")).toContainText("120–140 kg/ha");

  // Fertiliser: too much area is refused and what was typed stays; half the rate does not score, the full rate does.
  await page.goto("/fertiliser");
  await expect(seen(page, "fert-schedule")).toContainText("2026-08-16 – 2026-08-21");
  await save(page, "fertiliser", { date: "2026-08-16", product: "urea", kg: "144", areaHa: "3" }, false);
  await expect(seen(page, "errors-fertiliser")).toContainText("Area covered, ha (0.01 – 1.2)");
  await expect(kind(page, "fertiliser").locator('[name="kg"]')).toHaveValue("144");
  await save(page, "fertiliser", { areaHa: "1.2" });
  await expect(seen(page, "fert-match")).toContainText("50%");
  await page.goto("/");
  await expect(seen(page, "record-fert-rate")).toContainText("50% of the recommended rate");
  await expect(page.locator("label", { has: page.getByTestId("points-fert-rate") }).getByRole("checkbox")).toBeDisabled();
  await page.goto("/fertiliser");
  await save(page, "fertiliser", { date: "2026-09-05", product: "urea", kg: "144", areaHa: "1.2" });
  await expect(seen(page, "fert-match")).toContainText("matches the recommended rate");
  await expect(seen(page, "fert-short")).toContainText("P₂O₅, K₂O");
  await save(page, "leaf_colour", { date: "2026-09-12", pale: "7", applied: "yes" });
  await expect(seen(page, "tile-leaf")).toContainText("Nitrogen needed");

  await page.goto("/water");
  for (const [date, depthCm] of [["2026-09-10", "-4"], ["2026-09-14", "-15"]]) {
    await save(page, "water_level", { date, depthCm, event: "reading" });
  }
  await expect(seen(page, "water-advice")).toContainText("irrigate up to 5 cm");
  await save(page, "water_season", { irrigations: "9", irrigationMm: "700", rainMm: "540", preSeason: "short" });
  await expect(seen(page, "tile-litres")).toContainText("2,000 l/kg");
  await save(page, "water_quality", { date: "2026-09-10", point: "inlet", ph: "6.8", ec: "2.4", look: "clear" });
  await expect(seen(page, "tile-quality")).toContainText("Too salty for paddy.");

  await page.goto("/photos");
  await save(page, "scouting", { date: "2026-09-10", pest: "rat", damagePct: "3", action: "watch" });

  // Burned straw earns only the record points; changing it to incorporated earns both.
  await page.goto("/straw");
  await save(page, "straw", { date: "2026-06-20", method: "burned", tonnes: "5", decomposer: "no" });
  await expect(seen(page, "carbon-table")).toContainText("Straw burning");
  await page.goto("/");
  await expect(seen(page, "record-straw-recycle")).toContainText("burned");
  await page.goto("/straw");
  await save(page, "straw", { method: "incorporated" });
  await expect(kind(page, "straw")).toContainText("Worked into the soil");
  await expect(seen(page, "tile-carbon-saving")).toContainText("Dry spells recorded: 1");

  await page.goto("/income");
  await save(page, "income", {
    tonnesSold: "7.44", price: "1500", deductionPct: "18", subsidies: "2000", seed: "400", fertiliserCost: "700",
    pesticideCost: "350", machinery: "1600", labour: "600", waterCost: "0", rent: "900",
  });
  await expect(seen(page, "income-net")).toContainText("RM 6,601 for the plot");

  // Everything but the plant photos: 95 points, and the overview shows each tab.
  await page.goto("/");
  await expect(seen(page, "total")).toHaveText("95 / 100");
  await expect(seen(page, "overview-field")).toContainText("2 of 4 records");
  await expect(seen(page, "overview-fertiliser")).toContainText("100% of the N rate");
  await page.getByRole("button", { name: "BM, Bahasa Melayu" }).click();
  await expect(seen(page, "record-income")).toContainText("pendapatan bersih RM 5,501 sehektar");

  // With results on screen, every tab still fits a phone and passes the accessibility checks.
  await page.setViewportSize({ width: 360, height: 740 });
  for (const path of ["/", ...TABS]) {
    await page.goto(path);
    await expect(page.locator(".record-kind, .card").first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), path).toBe(true);
    await expectNoAxeViolations(page);
  }
  await page.setViewportSize({ width: 1280, height: 844 });

  if (process.env.SHOTS) {
    for (const [lang, name] of [["ms", "BM, Bahasa Melayu"], ["en", "EN, English"]]) {
      for (const [device, width] of [["laptop", 1280], ["phone", 390]] as const) {
        await page.setViewportSize({ width, height: 844 });
        for (const path of ["/", ...TABS]) {
          await page.goto(path);
          await page.getByRole("button", { name }).click();
          await page.waitForTimeout(900);
          await page.screenshot({ path: `${process.env.SHOTS}/${device}-${lang}-${path.slice(1) || "score"}.png`, fullPage: true });
        }
      }
    }
    await page.setViewportSize({ width: 1280, height: 844 });
  }

  await page.getByRole("button", { name: "EN, English" }).click();
  for (const path of TABS) {
    await page.goto(path);
    await expect(page.locator(".record-kind").first()).toBeVisible();
    await clear(page);
  }
  await page.goto("/soil");
  await page.getByRole("button", { name: /^Remove soil test/ }).click();
  await expect(seen(page, "soil-none")).toBeVisible();
  await page.goto("/crop");
  await page.getByRole("button", { name: "Remove Main season 2026" }).click();
  await expect(seen(page, "crop-none")).toBeVisible();
  await page.goto("/");
  await expect(seen(page, "total")).toHaveText("0 / 100");
});
