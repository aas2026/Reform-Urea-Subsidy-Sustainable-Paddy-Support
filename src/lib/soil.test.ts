import { describe, expect, it } from "vitest";
import { baseNeed, classFactor, fertilisers, limeBands, TARGET_PH } from "@/data/soil";
import { classify, limeRate, nutrientNeed, parseSoilTest, phStatus, productPlan, soilAdvice } from "./soil";

describe("config", () => {
  it("lime bands run from lowest pH up and stop at the target minimum", () => {
    const belows = limeBands.map((b) => b.below);
    expect([...belows].sort((a, b) => a - b)).toEqual(belows);
    expect(belows[belows.length - 1]).toBe(TARGET_PH.min);
    for (let i = 1; i < limeBands.length; i++) expect(limeBands[i].tPerHa).toBeLessThan(limeBands[i - 1].tPerHa);
  });

  it("class factors lower the rate as the soil gets richer", () => {
    expect(classFactor.low).toBeGreaterThan(classFactor.medium);
    expect(classFactor.medium).toBeGreaterThan(classFactor.high);
  });
});

describe("pH and liming", () => {
  it("classes pH against the slide's 5.3 to 6.1 target", () => {
    expect(phStatus(5.29)).toBe("low");
    expect(phStatus(5.3)).toBe("target");
    expect(phStatus(6.1)).toBe("target");
    expect(phStatus(6.2)).toBe("high");
  });

  it("recommends lime only below the target, more for more acid soil", () => {
    expect(limeRate(4.2)).toBe(limeBands[0].tPerHa);
    expect(limeRate(4.8)).toBe(limeBands[1].tPerHa);
    expect(limeRate(5.2)).toBe(limeBands[2].tPerHa);
    expect(limeRate(5.3)).toBe(0);
    expect(limeRate(6.5)).toBe(0);
  });
});

describe("nutrient need", () => {
  it("classifies low, medium and high at the boundaries", () => {
    const limits = { lowBelow: 15, highFrom: 30 };
    expect(classify(14.9, limits)).toBe("low");
    expect(classify(15, limits)).toBe("medium");
    expect(classify(30, limits)).toBe("high");
  });

  it("adjusts P and K by soil class and keeps N at the base", () => {
    const need = nutrientNeed({ availableP: 5, exchangeableK: 0.9 });
    expect(need).toEqual({
      N: baseNeed.N,
      P2O5: Math.round(baseNeed.P2O5 * classFactor.low),
      K2O: Math.round(baseNeed.K2O * classFactor.high),
      pClass: "low",
      kClass: "high",
    });
  });
});

describe("productPlan", () => {
  it("supplies at least the nutrient need, within rounding", () => {
    const need = { N: 120, P2O5: 60, K2O: 60 };
    const plan = productPlan(need);
    const supplied = { N: 0, P2O5: 0, K2O: 0 };
    for (const p of plan) {
      const f = fertilisers[p.id];
      supplied.N += p.kgPerHa * f.N;
      supplied.P2O5 += p.kgPerHa * f.P2O5;
      supplied.K2O += p.kgPerHa * f.K2O;
    }
    for (const k of ["N", "P2O5", "K2O"] as const) expect(supplied[k]).toBeGreaterThan(need[k] - 3);
  });

  it("never gives a negative amount and shows bags and per-relong amounts", () => {
    const plan = productPlan({ N: 10, P2O5: 90, K2O: 5 });
    for (const p of plan) expect(p.kgPerHa).toBeGreaterThanOrEqual(0);
    const compound = plan.find((p) => p.id === "compound")!;
    expect(compound.bagsPerHa).toBeCloseTo(compound.kgPerHa / 50, 1);
    expect(compound.kgPerRelong).toBe(Math.round(compound.kgPerHa * 0.2878));
  });

  it("soilAdvice puts it together", () => {
    const a = soilAdvice({ pH: 4.8, availableP: 20, exchangeableK: 0.3 });
    expect(a.phStatus).toBe("low");
    expect(a.limeTPerHa).toBeGreaterThan(0);
    expect(a.products).toHaveLength(3);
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
