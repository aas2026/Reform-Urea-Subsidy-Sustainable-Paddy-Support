import { describe, expect, it } from "vitest";
import { categories, ratingBands } from "@/data/scorecard";
import { dictionary, fill, LANGS, type Key } from "@/i18n/dictionary";
import { bandRanges, maxScore, ratingBand } from "./score";

// ARCHITECTURE.md section 5.2: the "How the score works" panel is generated
// from the config, so it cannot drift from the scoring.

const howKeys = (Object.keys(dictionary.en) as Key[]).filter((k) => k.startsWith("how"));
const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe("band ranges for the panel", () => {
  const ranges = bandRanges(maxScore(categories));

  it("matches the section 5.1 table", () => {
    expect(ranges).toEqual([
      { id: "strong", min: 80, max: 100 },
      { id: "good", min: 60, max: 79 },
      { id: "developing", min: 40, max: 59 },
      { id: "starting", min: 0, max: 39 },
    ]);
  });

  it("agrees with ratingBand() at both ends of every range", () => {
    for (const r of ranges) {
      expect(ratingBand(r.min)).toBe(r.id);
      expect(ratingBand(r.max)).toBe(r.id);
    }
  });

  it("covers 0 to the maximum with no gaps or overlaps", () => {
    const ascending = [...ranges].reverse();
    expect(ascending[0].min).toBe(0);
    expect(ascending[ascending.length - 1].max).toBe(maxScore(categories));
    for (let i = 1; i < ascending.length; i++) {
      expect(ascending[i].min).toBe(ascending[i - 1].max + 1);
    }
  });

  it("follows a change in the thresholds instead of keeping old numbers", () => {
    const moved = ratingBands.map((b) => (b.id === "good" ? { ...b, min: 65 } : b));
    expect(bandRanges(100, moved).find((r) => r.id === "developing")).toEqual({
      id: "developing",
      min: 40,
      max: 64,
    });
  });
});

describe("panel text", () => {
  it("has every line in English and Bahasa Melayu", () => {
    expect(howKeys.length).toBeGreaterThan(0);
    for (const lang of LANGS) {
      for (const k of howKeys) expect(dictionary[lang][k].trim()).not.toBe("");
    }
  });

  it("types no numbers into the text; they all come from the config", () => {
    for (const lang of LANGS) {
      for (const k of howKeys) expect(dictionary[lang][k], `${lang}.${k}`).not.toMatch(/\d/);
    }
  });

  it("uses the same placeholders in both languages", () => {
    for (const k of howKeys) {
      expect(placeholders(dictionary.ms[k]), k).toEqual(placeholders(dictionary.en[k]));
    }
  });

  it("fills the total line from the config", () => {
    const values = { count: categories.length, max: maxScore(categories) };
    expect(fill(dictionary.en.howSum, values)).toBe(
      "A category subtotal is the sum of its earned points. The total is the sum of the 5 category subtotals, out of 100.",
    );
    expect(fill(dictionary.ms.howSum, values)).toContain("5 subjumlah kategori, daripada 100");
  });

  it("says it is not an eligibility decision or a measure of yield or income", () => {
    expect(dictionary.en.howNotDecision).toMatch(/not an eligibility decision/i);
    expect(dictionary.en.howNotDecision).toMatch(/yield or income/i);
    expect(dictionary.ms.howNotDecision).toMatch(/bukan keputusan kelayakan/i);
  });

  it("never words a band or the panel like an eligibility outcome", () => {
    const banned = /\b(eligible|approved|qualified|rejected|layak|lulus|ditolak)\b/i;
    for (const lang of LANGS) {
      for (const k of howKeys) expect(dictionary[lang][k], `${lang}.${k}`).not.toMatch(banned);
    }
  });
});

describe("fill() failure paths", () => {
  it("throws when a placeholder has no value, rather than showing {max} on screen", () => {
    expect(() => fill(dictionary.en.howRangeValue, { min: 0 })).toThrow("No value for {max}");
  });

  it("leaves text without placeholders unchanged", () => {
    expect(fill(dictionary.en.howTitle, {})).toBe("How the score works");
  });
});
