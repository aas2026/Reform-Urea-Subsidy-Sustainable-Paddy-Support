import { describe, expect, it } from "vitest";
import { categories, ratingBands, type BandId, type Category } from "@/data/scorecard";
import { bandLabelKey, dictionary, LANGS } from "@/i18n/dictionary";
import { categorySubtotal, maxScore, ratingBand, tickedActivities, totalScore, validateConfig } from "./score";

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

describe("slide guidance (ARCHITECTURE.md section 4.1, not scored)", () => {
  const byId = (id: string) => categories.find((c) => c.id === id)!;

  it("soil health shows the pH 5.3 to 6.1 target in EN and BM", () => {
    expect(byId("soil-health").guidance).toEqual({
      en: "Target soil pH 5.3 to 6.1 (slide baseline for IADA Seberang Perak).",
      ms: "Sasaran pH tanah 5.3 hingga 6.1 (garis asas slaid bagi IADA Seberang Perak).",
    });
  });

  it("straw recycling shows the no open burning note in EN and BM", () => {
    expect(byId("straw").guidance).toEqual({
      en: "No open burning. Break down straw without burning.",
      ms: "Jangan bakar jerami secara terbuka. Uraikan jerami tanpa membakar.",
    });
  });

  it("only soil health and straw recycling carry guidance", () => {
    expect(categories.filter((c) => c.guidance).map((c) => c.id)).toEqual(["soil-health", "straw"]);
  });

  it("guidance leaves the weights, activity points and 100/100 unchanged", () => {
    expect(validateConfig(categories)).toEqual([]);
    expect(maxScore(categories)).toBe(100);
    expect(categories.map((c) => c.weight)).toEqual([25, 25, 20, 20, 10]);
    expect(categories.map((c) => c.activities.length)).toEqual([2, 2, 2, 2, 2]);
    expect(totalScore(categories, new Set(allIds))).toBe(100);
    const stripped: Category[] = categories.map((c) => ({ ...c, guidance: undefined }));
    for (const sel of [new Set<string>(), new Set(["soil-test", "straw-recycle"]), new Set(allIds)]) {
      expect(totalScore(categories, sel)).toBe(totalScore(stripped, sel));
    }
  });

  it("flags guidance that is missing its Bahasa Melayu or English text", () => {
    const broken: Category[] = categories.map((c) =>
      c.id === "straw" ? { ...c, guidance: { en: "No open burning.", ms: " " } } : c,
    );
    expect(validateConfig(broken)).toEqual([
      '"Straw recycling" guidance needs both English and Bahasa Melayu text.',
    ]);
    const noEnglish: Category[] = categories.map((c) =>
      c.id === "soil-health" ? { ...c, guidance: { en: "", ms: "Sasaran pH" } } : c,
    );
    expect(validateConfig(noEnglish)).toEqual([
      '"Soil health" guidance needs both English and Bahasa Melayu text.',
    ]);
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

describe("rating band (ARCHITECTURE.md 5.1)", () => {
  it.each<[number, BandId]>([
    [0, "starting"],
    [39, "starting"],
    [40, "developing"],
    [59, "developing"],
    [60, "good"],
    [79, "good"],
    [80, "strong"],
    [100, "strong"],
  ])("a total of %i is in the %s band", (total, band) => {
    expect(ratingBand(total)).toBe(band);
  });

  it("covers 0 to 100 with no gaps or overlaps, each band one unbroken range", () => {
    const seen: BandId[] = [];
    for (let total = 0; total <= 100; total++) {
      const band = ratingBand(total);
      expect(ratingBands.map((b) => b.id)).toContain(band);
      if (seen[seen.length - 1] !== band) {
        expect(seen).not.toContain(band); // a band never reappears after another
        seen.push(band);
      }
    }
    expect(seen).toEqual(["starting", "developing", "good", "strong"]);
  });

  it("bands are ordered highest first and the lowest starts at 0", () => {
    const mins = ratingBands.map((b) => b.min);
    expect([...mins].sort((a, b) => b - a)).toEqual(mins);
    expect(mins[mins.length - 1]).toBe(0);
  });

  it("fractional totals near a boundary stay in the lower band", () => {
    expect(ratingBand(39.5)).toBe("starting");
    expect(ratingBand(59.9)).toBe("developing");
    expect(ratingBand(79.99)).toBe("good");
  });

  it("the band config passes validation", () => {
    expect(validateConfig(categories, ratingBands)).toEqual([]);
  });

  it("rejects bands listed out of order", () => {
    const bad = [...ratingBands].reverse();
    expect(validateConfig(categories, bad)).toContain(
      "Rating bands must be listed highest first with no repeated thresholds.",
    );
  });

  it("rejects bands whose lowest band does not start at 0", () => {
    const bad = ratingBands.map((b) => (b.id === "starting" ? { ...b, min: 10 } : b));
    expect(validateConfig(categories, bad)).toContain("The lowest rating band must start at 0.");
  });

  it("the note beside the band says it is not an eligibility decision", () => {
    expect(dictionary.en.bandNote).toMatch(/not an eligibility decision/i);
    expect(dictionary.ms.bandNote).toMatch(/bukan keputusan kelayakan/i);
  });

  it("the slide's illustrative 78.8 reads as Good practice", () => {
    expect(ratingBand(78.8)).toBe("good");
  });

  it("follows the live total: nothing ticked is Getting started, everything ticked is Strong", () => {
    expect(ratingBand(totalScore(categories, new Set()))).toBe("starting");
    expect(ratingBand(totalScore(categories, new Set(allIds)))).toBe("strong");
  });

  it("puts out-of-range totals in the nearest band instead of failing", () => {
    expect(ratingBand(-5)).toBe("starting");
    expect(ratingBand(150)).toBe("strong");
  });

  it("every band has an English and Bahasa Melayu label", () => {
    for (const band of ratingBands) {
      for (const lang of LANGS) {
        expect(dictionary[lang][bandLabelKey[band.id]].trim()).not.toBe("");
      }
    }
  });

  it("no band label reads like an eligibility decision", () => {
    const banned =
      /eligib|approv|qualif|reject|pass|fail|layak|lulus|gagal|diluluskan|ditolak|kelayakan/i;
    for (const band of ratingBands) {
      for (const lang of LANGS) {
        expect(dictionary[lang][bandLabelKey[band.id]]).not.toMatch(banned);
      }
    }
  });
});

describe("tickedActivities (print summary, ARCHITECTURE.md section 7)", () => {
  const soil = categories.find((c) => c.id === "soil-health")!;

  it("returns nothing when no box is ticked", () => {
    expect(tickedActivities(soil, new Set())).toEqual([]);
  });
  it("returns only the ticked activities, in config order", () => {
    const ids = tickedActivities(soil, new Set(["soil-results", "soil-test"])).map((a) => a.id);
    expect(ids).toEqual(["soil-test", "soil-results"]);
  });
  it("ignores IDs from other categories and unknown IDs", () => {
    expect(tickedActivities(soil, new Set(["straw-recycle", "no-such-id"]))).toEqual([]);
  });
  it("the ticked activities' points add up to the category subtotal", () => {
    const checked = new Set(allIds.filter((_, i) => i % 2 === 0));
    for (const c of categories) {
      const sum = tickedActivities(c, checked).reduce((s, a) => s + a.points, 0);
      expect(sum).toBe(categorySubtotal(c, checked));
    }
  });
});
