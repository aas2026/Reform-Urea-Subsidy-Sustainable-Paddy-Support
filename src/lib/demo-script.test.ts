import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { categories } from "@/data/scorecard";
import { dictionary, bandLabelKey } from "@/i18n/dictionary";
import { categorySubtotal, ratingBand, totalScore } from "./score";

// docs/DEMO-SCRIPT.md promises a total and band after each step. Replay the
// steps through score.ts so the script cannot drift from the scoring.

type Step = {
  row: string;
  action: "tick" | "untick" | "reset" | "none";
  labels: string[];
  total?: number;
  band?: string;
  subtotals: { name: string; value: number; weight: number }[];
  mentionsTotal: boolean;
};

const categoryNames = categories.map((c) => c.name.en);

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
      // A step does one thing: tick, untick or reset. Mixed steps are refused by replay().
      const verb = doCell.replace(/^\*\*\w+\.\*\* /, "");
      const action = /^Tick\b/.test(verb)
        ? "tick"
        : /^Untick\b/.test(verb)
          ? "untick"
          : /\*\*Set semula\*\* \(Reset\)|^Press \*\*Reset\*\*/.test(verb)
            ? "reset"
            : "none";
      const labels = [...doCell.matchAll(/["“]([^"”]+)["”]/g)].map((m) => m[1]);
      const m = shows.match(/\*\*(\d+) \/ 100\*\* · ([^.|]+?)\s*$/);
      const subtotals = [...shows.matchAll(/([A-Z][a-z]+(?: [a-z]+)*) (\d+) \/ (\d+)/g)]
        .filter((s) => categoryNames.includes(s[1]))
        .map((s) => ({ name: s[1], value: Number(s[2]), weight: Number(s[3]) }));
      return {
        row,
        action,
        labels,
        total: m ? Number(m[1]) : undefined,
        band: m?.[2],
        subtotals,
        mentionsTotal: /\/ ?100/.test(shows),
      };
    });
}

function replay(steps: Step[]): string[] {
  const problems: string[] = [];
  const checked = new Set<string>();
  for (const s of steps) {
    if (s.mentionsTotal && s.total === undefined) {
      problems.push(`Write the total as "**N / 100** · Band" at the end of: ${s.row}`);
    }
    if (s.labels.length > 0 && s.action !== "tick" && s.action !== "untick") {
      problems.push(`Quoted activities but the step does not start with Tick or Untick: ${s.row}`);
    }
    if (/\b[Uu]ntick\b/.test(s.row.split("|")[2]) && s.action === "tick") {
      problems.push(`Split ticking and unticking into separate steps: ${s.row}`);
    }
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
    for (const sub of s.subtotals) {
      const c = categories.find((c) => c.name.en === sub.name)!;
      const value = categorySubtotal(c, checked);
      if (value !== sub.value || c.weight !== sub.weight) {
        problems.push(`Expected ${sub.name} ${sub.value} / ${sub.weight} but score.ts gives ${value} / ${c.weight} in: ${s.row}`);
      }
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

  it("has 13 numbered steps, and the 9 scoring ones all promise a total", () => {
    // Update these counts deliberately when the script changes.
    expect(steps).toHaveLength(13);
    expect(steps.filter((s) => s.total !== undefined)).toHaveLength(9);
    expect(steps.flatMap((s) => s.subtotals)).toHaveLength(3);
  });

  it("every promised total and band matches score.ts", () => {
    expect(replay(steps)).toEqual([]);
  });

  it("starts and ends at 0, reaches Strong practice once and shows the band in BM", () => {
    const totals = steps.flatMap((s) => (s.total === undefined ? [] : [s.total]));
    expect(totals[0]).toBe(0);
    expect(totals.at(-1)).toBe(0);
    expect(steps.filter((s) => s.band === "Strong practice")).toHaveLength(1);
    expect(steps.some((s) => s.band === dictionary.ms.bandGood)).toBe(true);
  });

  it("catches a wrong total, band or subtotal, an unknown activity and an unreadable total", () => {
    const bad = parseSteps(
      [
        '| 1 | Tick "Complete a soil test" | x | Soil health 15 / 25. **15 / 100** · Getting started |',
        '| 2 | Tick "Plant more trees" | x | **10 / 100** · Good practice |',
        '| 3 | Tick "Record farm income for the season" | x | 20/100, Getting started |',
        '| 4 | Tick "Complete a soil test" and untick "Record farm income for the season" | x | — |',
      ].join("\n"),
    );
    const problems = replay(bad);
    expect(problems).toEqual([
      expect.stringMatching(/Expected Soil health 15 \/ 25 but score.ts gives 10 \/ 25/),
      expect.stringMatching(/Expected 15 but score.ts gives 10/),
      expect.stringMatching(/Unknown activity "Plant more trees"/),
      expect.stringMatching(/Band "Good practice" does not match 10/),
      expect.stringMatching(/Write the total as/),
      expect.stringMatching(/Split ticking and unticking/),
    ]);
  });
});
