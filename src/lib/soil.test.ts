import { describe, expect, it } from "vitest";
import { limeBands, schedule } from "@/data/soil";
import { classify, limeRate, nutrientNeed, parseSoilTest, phStatus, plannedLines, productPlan, soilAdvice, stagePlan } from "./soil";

describe("config", () => {
  it("lime bands run from lowest pH up, with less lime as pH rises", () => {
    for (let i = 1; i < limeBands.length; i++) {
      expect(limeBands[i].below).toBeGreaterThan(limeBands[i - 1].below);
      expect(limeBands[i].tPerHa).toBeLessThan(limeBands[i - 1].tPerHa);
    }
  });
});

describe("pH and liming", () => {
  it("classes pH against the slide's 5.3 to 6.1 target", () => {
    expect(phStatus(5.29)).toBe("low");
    expect(phStatus(5.3)).toBe("target");
    expect(phStatus(6.1)).toBe("target");
    expect(phStatus(6.2)).toBe("high");
  });

  it("follows the DOA lime table at its edges", () => {
    expect([3.5, 3.51, 4.49, 4.5, 4.99, 5, 5.2, 6.5].map(limeRate)).toEqual([5, 3, 3, 1, 1, 0, 0, 0]);
  });
});

describe("nutrient need", () => {
  it("classifies low, medium and high at the boundaries", () => {
    const limits = { lowBelow: 15, highFrom: 30 };
    expect(classify(14.9, limits)).toBe("low");
    expect(classify(15, limits)).toBe("medium");
    expect(classify(30, limits)).toBe("high");
  });

  it("adds up the DOA schedule, without MAP or MOP where the soil is already high", () => {
    expect(nutrientNeed({ availableP: 5, exchangeableK: 0.1 })).toEqual({ N: 110, P2O5: 70, K2O: 80, pClass: "low", kClass: "low" });
    expect(nutrientNeed({ availableP: 40, exchangeableK: 0.9 })).toEqual({ N: 104, P2O5: 42, K2O: 62, pClass: "high", kClass: "high" });
  });
});

describe("productPlan and stagePlan", () => {
  it("gives the DOA season totals: 240 kg compound, 80 kg urea, 150 kg supplementary", () => {
    const kg = Object.fromEntries(productPlan(schedule).map((p) => [p.id, p.kgPerHa]));
    expect(kg).toEqual({ compound: 240, map: 55, mop: 30, urea: 80, supplementary: 150 });
    expect(productPlan(schedule)[0]).toMatchObject({ bagsPerHa: 4.8, kgPerRelong: 69 });
  });

  it("times each stage by method and maturity", () => {
    const urea = (m: "direct" | "transplant", d: number) => stagePlan(schedule, m, d, "2026-08-01").find((r) => r.product === "urea")!;
    expect(urea("direct", 100)).toMatchObject({ days: [25, 30], from: "2026-08-26", to: "2026-08-31" });
    expect(urea("direct", 113).days).toEqual([30, 35]);
    expect(urea("transplant", 120).days).toEqual([25, 30]);
    expect(stagePlan(schedule, "direct", 110, null)[0].from).toBeNull();
  });

  it("soilAdvice puts it together", () => {
    const a = soilAdvice({ pH: 4.8, availableP: 20, exchangeableK: 0.3 });
    expect(a.phStatus).toBe("low");
    expect(a.limeTPerHa).toBeGreaterThan(0);
    expect(a.products).toHaveLength(5);
    expect(plannedLines({ availableP: 20, exchangeableK: 0.3 })).toHaveLength(7);
  });
});

describe("parseSoilTest", () => {
  const good = { sampleDate: "2026-11-20", lab: " MARDI Seberang Perai ", pH: "4.85", organicMatter: "", availableP: "12", exchangeableK: "0.25" };

  it("accepts a complete test and trims text", () => {
    expect(parseSoilTest(good)).toEqual({
      ok: true,
      value: { sampleDate: "2026-11-20", lab: "MARDI Seberang Perai", pH: 4.85, organicMatter: null, availableP: 12, exchangeableK: 0.25 },
    });
  });

  it("lists every wrong field", () => {
    expect(parseSoilTest({ sampleDate: "x", lab: "a".repeat(81), pH: "12", organicMatter: "-1", availableP: "", exchangeableK: "abc" })).toEqual({
      ok: false,
      errors: ["sampleDate", "lab", "pH", "organicMatter", "availableP", "exchangeableK"],
    });
  });
});
