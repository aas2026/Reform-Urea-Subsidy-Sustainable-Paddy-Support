import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { categories } from "@/data/scorecard";
import { dictionary, bandLabelKey } from "@/i18n/dictionary";
import { ratingBand, totalScore } from "./score";

// docs/DEMO-SCRIPT.md promises a total and band after each step. Replay the
// steps through score.ts so the script cannot drift from the scoring.

type Step = { row: string; action: "tick" | "untick" | "reset" | "none"; labels: string[]; total?: number; band?: string };

const activityIdByLabel = new Map(
  categories.flatMap((c) => c.activities.flatMap((a) => [[a.label.en, a.id], [a.label.ms, a.id]] as const)),
);
const bandIdByLabel = new Map(
  (["en", "ms"] as const).flatMap((lang) =>
    Object.entries(bandLabelKey).map(([id, key]) => [dictionary[lang][key], id] as const),
  ),
);

function parseSteps(markdown: string): Step[] {
  return markdown
    .split("\n")
    .filter((line) => /^\| \d+ \|/.test(line))
    .map((row) => {
      const [, , doCell, , shows] = row.split("|").map((c) => c.trim());
      const action = /^\*\*\w+\.\*\* Tick|^Tick/.test(doCell)
        ? "tick"
        : /^Untick/.test(doCell)
          ? "untick"
          : /Reset/.test(doCell)
            ? "reset"
            : "none";
      const labels = action === "tick" || action === "untick" ? [...doCell.matchAll(/"([^"]+)"/g)].map((m) => m[1]) : [];
      const m = shows.match(/\*\*(\d+) \/ 100\*\* · ([^.|]+?)\s*$/);
      return { row, action, labels, total: m ? Number(m[1]) : undefined, band: m?.[2] };
    });
}

function replay(steps: Step[]): string[] {
  const problems: string[] = [];
  const checked = new Set<string>();
  for (const s of steps) {
    if (s.action === "reset") checked.clear();
    for (const label of s.labels) {
      const id = activityIdByLabel.get(label);
      if (!id) {
        problems.push(`Unknown activity "${label}" in: ${s.row}`);
        continue;
      }
      if (s.action === "tick") checked.add(id);
      else checked.delete(id);
    }
    if (s.total === undefined) continue;
    const total = totalScore(categories, checked);
    if (total !== s.total) problems.push(`Expected ${s.total} but score.ts gives ${total} in: ${s.row}`);
    const band = bandIdByLabel.get(s.band!);
    if (band !== ratingBand(total)) problems.push(`Band "${s.band}" does not match ${total} in: ${s.row}`);
  }
  return problems;
}

describe("docs/DEMO-SCRIPT.md", () => {
  const script = readFileSync(join(__dirname, "../../docs/DEMO-SCRIPT.md"), "utf8");
  const steps = parseSteps(script);

  it("has numbered steps, and most of them promise a total", () => {
    expect(steps.length).toBeGreaterThanOrEqual(10);
    expect(steps.filter((s) => s.total !== undefined).length).toBeGreaterThanOrEqual(7);
  });

  it("every promised total and band matches score.ts", () => {
    expect(replay(steps)).toEqual([]);
  });

  it("starts and ends at 0 and reaches the Strong practice band once", () => {
    const totals = steps.flatMap((s) => (s.total === undefined ? [] : [s.total]));
    expect(totals[0]).toBe(0);
    expect(totals.at(-1)).toBe(0);
    expect(steps.some((s) => s.band === "Strong practice")).toBe(true);
  });

  it("catches a wrong total, a wrong band and an unknown activity", () => {
    const bad = parseSteps(
      [
        '| 1 | Tick "Complete a soil test" | x | **15 / 100** · Getting started |',
        '| 2 | Tick "Plant more trees" | x | **10 / 100** · Good practice |',
      ].join("\n"),
    );
    const problems = replay(bad);
    expect(problems).toHaveLength(3);
    expect(problems[0]).toMatch(/Expected 15 but score.ts gives 10/);
    expect(problems[1]).toMatch(/Unknown activity "Plant more trees"/);
    expect(problems[2]).toMatch(/Band "Good practice" does not match 10/);
  });
});
