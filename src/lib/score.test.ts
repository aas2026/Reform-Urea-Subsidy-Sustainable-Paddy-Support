import { describe, expect, it } from "vitest";
import { categories, type Category } from "@/data/scorecard";
import { categorySubtotal, maxScore, totalScore, validateConfig } from "./score";

const allIds = categories.flatMap((c) => c.activities.map((a) => a.id));

describe("score card configuration", () => {
  it("has exactly five categories", () => {
    expect(categories).toHaveLength(5);
  });
  it("uses the capstone slide weights", () => {
    expect(categories.map((c) => [c.name.en, c.weight])).toEqual([
      ["Soil health", 25],
      ["Fertiliser efficiency", 25],
      ["Straw recycling", 20],
      ["Farmer outcomes", 20],
      ["Environmental performance", 10],
    ]);
  });
  it("weights add to 100 and activity points add to each weight", () => {
    expect(validateConfig(categories)).toEqual([]);
    expect(maxScore(categories)).toBe(100);
  });
});

describe("BRIEF.md acceptance checks", () => {
  const soil = categories.find((c) => c.id === "soil-health")!;
  it("checking only the soil test gives soil health 10/25 and 10/100 overall", () => {
    const sel = new Set(["soil-test"]);
    expect(categorySubtotal(soil, sel)).toBe(10);
    expect(totalScore(categories, sel)).toBe(10);
  });
  it("checking both soil health activities gives 25/25 and 25/100 overall", () => {
    const sel = new Set(["soil-test", "soil-results"]);
    expect(categorySubtotal(soil, sel)).toBe(25);
    expect(totalScore(categories, sel)).toBe(25);
  });
  it("unchecking an activity removes its points", () => {
    const sel = new Set(["soil-test", "soil-results"]);
    sel.delete("soil-results");
    expect(categorySubtotal(soil, sel)).toBe(10);
    expect(totalScore(categories, sel)).toBe(10);
  });
});

describe("scoring", () => {
  it("scores 0 when nothing is checked", () => {
    const none = new Set<string>();
    expect(totalScore(categories, none)).toBe(0);
    for (const c of categories) expect(categorySubtotal(c, none)).toBe(0);
  });

  it("checking each activity adds exactly its assigned points", () => {
    for (const c of categories) {
      for (const a of c.activities) {
        const one = new Set([a.id]);
        expect(totalScore(categories, one)).toBe(a.points);
        expect(categorySubtotal(c, one)).toBe(a.points);
      }
    }
  });

  it("adds points cumulatively as activities are checked", () => {
    const checked = new Set<string>();
    let expected = 0;
    for (const c of categories) {
      for (const a of c.activities) {
        checked.add(a.id);
        expected += a.points;
        expect(totalScore(categories, checked)).toBe(expected);
      }
    }
  });

  it("scores 100 when every activity is checked", () => {
    const all = new Set(allIds);
    expect(totalScore(categories, all)).toBe(100);
    for (const c of categories) expect(categorySubtotal(c, all)).toBe(c.weight);
  });
});

describe("translations", () => {
  it("every category and activity has English and Bahasa Melayu text", () => {
    for (const c of categories) {
      expect(c.name.en.trim()).not.toBe("");
      expect(c.name.ms.trim()).not.toBe("");
      for (const a of c.activities) {
        expect(a.label.en.trim()).not.toBe("");
        expect(a.label.ms.trim()).not.toBe("");
      }
    }
  });
});

describe("failure paths", () => {
  const clone = (): Category[] => structuredClone(categories);

  it("rejects weights that do not add up to 100", () => {
    const bad = clone();
    bad[0].weight = 30;
    bad[0].activities[1].points = 20;
    expect(validateConfig(bad)).toContain("Category weights add up to 105, not 100.");
  });

  it("rejects a category whose activity points do not match its weight", () => {
    const bad = clone();
    bad[2].activities[0].points = 10;
    expect(validateConfig(bad)).toContain(
      '"Straw recycling" activities add up to 15, but its weight is 20.',
    );
  });

  it("rejects duplicate activity ids", () => {
    const bad = clone();
    bad[1].activities[0].id = "soil-test";
    expect(validateConfig(bad)).toContain('Duplicate activity id "soil-test".');
  });

  it("ignores unknown activity ids instead of adding points", () => {
    expect(totalScore(categories, new Set(["not-an-activity"]))).toBe(0);
  });
});
