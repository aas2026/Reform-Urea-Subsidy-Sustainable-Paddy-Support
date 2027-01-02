import { describe, expect, it } from "vitest";
import type { KindId } from "@/data/records";
import type { Season } from "./crop";
import {
  carbonEstimate, dryingEvents, fertiliserSummary, floweringWindow, incomeSummary, litresPerKg, nutrientEfficiency, waterAdvice, waterIssues,
  type SeasonData,
} from "./indicators";
import { sortRecords, type RecordData } from "./records";
import { formatNumber } from "./format";

const season = { id: 1, seasonType: "main", year: 2026, sowingDate: "2026-08-01", variety: "MR297", expectedHarvest: "2026-11-19", yieldTHa: 6, reportName: null } as Season;
const soil = { id: 1, sampleDate: "2026-06-01", lab: "", pH: 5, organicMatter: null, availableP: 20, exchangeableK: 0.3, reportName: null };
const data = (records: [KindId, RecordData][], more: Partial<SeasonData> = {}): SeasonData => ({
  records: sortRecords(records.map(([kind, d], i) => ({ id: i + 1, kind, data: d }))),
  soil, season, ...more,
});
const urea = (kg: number): [KindId, RecordData] => ["fertiliser", { date: "2026-09-01", product: "urea", kg, areaHa: 1.2 }];
const level = (date: string, depthCm: number, event = "reading"): [KindId, RecordData] => ["water_level", { date, depthCm, event }];
const straw = (method: string, date: string): [KindId, RecordData] => ["straw", { date, method, tonnes: 6, decomposer: "no" }];

describe("fertiliser", () => {
  it("spreads the total over the whole plot, whatever the product", () => {
    expect(fertiliserSummary(data([urea(120)]))!.used.N).toBeCloseTo(46);
    const other: [KindId, RecordData] = ["fertiliser", { date: "2026-09-01", product: "other", kg: 120, areaHa: 0.6, nPct: 20, pPct: 10, kPct: 5 }];
    expect(fertiliserSummary(data([other]))!.used).toEqual({ N: 20, P2O5: 10, K2O: 5 });
  });
  it("works out grain per kg N and the gain over the check plot", () => {
    const e = nutrientEfficiency(data([urea(120), ["n_check", { areaM2: 25, yieldTHa: 5.08 }]]))!;
    expect(e.perKgN).toBeCloseTo(6000 / 46);
    expect(e.extraPerKgN).toBeCloseTo(20);
    expect(e.perKgP).toBeNull();
  });
});

describe("water", () => {
  it("counts a dry spell only when readings show 3 days below the surface", () => {
    expect(dryingEvents(data([level("2026-09-01", -5), level("2026-09-02", 5)]))).toBe(0);
    expect(dryingEvents(data([level("2026-09-01", -5), level("2026-09-04", -15), level("2026-09-08", -15)]))).toBe(1);
    expect(dryingEvents(data([level("2026-09-01", -5), level("2026-09-04", -15), level("2026-09-05", 5), level("2026-09-10", -2), level("2026-09-13", -9)]))).toBe(2);
  });
  it("does not count the final drain", () =>
    expect(dryingEvents(data([level("2026-11-08", 0, "final_drain"), level("2026-11-09", -5), level("2026-11-14", -20)]))).toBe(0));
  it("advises by depth, and keeps the field flooded around flowering", () => {
    expect(waterAdvice(data([level("2026-09-01", -10)]))!.advice).toBe("ok");
    expect(waterAdvice(data([level("2026-09-01", -15)]))!.advice).toBe("irrigate");
    expect(floweringWindow(data([]))).toEqual({ from: "2026-10-13", to: "2026-10-27" });
    expect(waterAdvice(data([level("2026-10-20", 1)]))!.advice).toBe("keepFlooded");
  });
  it("gives litres per kg: 1,200 mm on 6 t/ha is 2,000", () =>
    expect(litresPerKg(data([["water_season", { irrigations: 8, irrigationMm: 700, rainMm: 500, preSeason: "short" }]]))).toBe(2000));
  it("flags water outside the limits", () => {
    expect(waterIssues({ ph: 6.5, ec: 0.4, ammoniacalN: null, look: "clear" })).toEqual([]);
    expect(waterIssues({ ph: 4, ec: 2.5, ammoniacalN: 3, look: "smelly" })).toEqual(["ph", "ec", "ammonia", "look"]);
  });
});

it("income: sales after deduction plus subsidies less costs", () => {
  const i = incomeSummary(data([["income", {
    tonnesSold: 8, price: 1500, deductionPct: 20, subsidies: 1000, seed: 400, fertiliserCost: 600, pesticideCost: 300,
    machinery: 1500, labour: 700, waterCost: 0, rent: 500,
  }]]))!;
  expect(i).toMatchObject({ revenue: 9600, subsidies: 1000, costs: 4000, net: 6600, costPerTonne: 500 });
  expect(i.netPerHa).toBeCloseTo(5500);
});

describe("greenhouse gas estimate", () => {
  it("needs dates", () => expect(carbonEstimate(data([], { season: null }))).toBeNull());
  it("flooded with no inputs is 1.22 kg CH4 per ha per day", () => {
    const c = carbonEstimate(data([]))!;
    expect(c.days).toBe(110);
    expect(c.total).toBeCloseTo(1.22 * 110 * 28);
    expect(c.potentialT).toBe(0);
    expect(c.assumed).toHaveLength(4);
  });
  it("straw worked in 5 t/ha: late costs far more methane than early", () => {
    const late = carbonEstimate(data([straw("incorporated", "2026-07-20")]))!;
    const early = carbonEstimate(data([straw("incorporated", "2026-06-01")]))!;
    expect(late.methane / (1.22 * 110 * 28)).toBeCloseTo(6 ** 0.59);
    expect(early.methane / (1.22 * 110 * 28)).toBeCloseTo(1.95 ** 0.59);
    expect(carbonEstimate(data([straw("baled", "2026-07-20")]))!.methane).toBeCloseTo(1.22 * 110 * 28);
  });
  it("one dry spell saves 29% of methane, less the extra nitrous oxide and 15% for uncertainty", () => {
    const c = carbonEstimate(data([urea(120), level("2026-09-01", -5), level("2026-09-05", -15)]))!;
    const ch4 = 1.22 * 110 * 28;
    const extraN2o = 46 * 0.002 * (44 / 28) * 265;
    expect(c.methane).toBeCloseTo(ch4 * 0.71);
    expect(c.urea).toBeCloseTo(100 * 0.2 * (44 / 12));
    expect(c.potentialT).toBeCloseTo(((ch4 * 0.29 - extraN2o) * 0.85 * 1.2) / 1000);
  });
  it("counts burned straw", () => {
    const c = carbonEstimate(data([straw("burned", "2026-07-20")]))!;
    expect(c.burning).toBeCloseTo(5000 * 0.8 * (0.0027 * 28 + 0.00007 * 265));
  });
});

it("formats numbers without a negative zero", () => {
  expect(formatNumber(1234.56)).toBe("1,235");
  expect(formatNumber(-0.2)).toBe("0");
  expect(formatNumber(2, 2)).toBe("2.00");
});
