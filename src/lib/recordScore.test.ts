import { describe, expect, it } from "vitest";
import { categories, currentSeason, farmer } from "@/data/scorecard";
import { seasonTypes } from "@/data/crop";
import { blockedByRecords, earnedByRecords, findSeason, NO_RECORDS, scoreRecords } from "./recordScore";
import type { KindId } from "@/data/records";
import type { FieldRecord, RecordData } from "./records";
import { totalScore } from "./score";
import type { SoilTest } from "./soil";

const total = (r: Partial<typeof NO_RECORDS>) => totalScore(categories, earnedByRecords({ ...NO_RECORDS, ...r }));

describe("earnedByRecords", () => {
  it("earns nothing without records", () => expect(total({})).toBe(0));
  it("gives 35 for a soil test", () => {
    expect([...earnedByRecords({ ...NO_RECORDS, soil: "2026-11-20" })]).toEqual(["soil-test", "soil-results", "fert-recommendation"]);
    expect(total({ soil: "2026-11-20" })).toBe(35);
  });
  it("gives 10 for this season's yield, even a failed harvest of 0", () => {
    expect(total({ yield: 6.2 })).toBe(10);
    expect(total({ yield: 0 })).toBe(10);
  });
  it("gives 5 for plant photos", () => expect(total({ photos: "2026-12-28" })).toBe(5));
  it("gives 15 for the rate, 15 + 5 for straw, 10 for income and 5 for water", () => {
    expect(total({ fertiliser: 98 })).toBe(15);
    expect(total({ strawMethod: "2026-07-01", strawRecord: "2026-07-01" })).toBe(20);
    expect(total({ strawRecord: "2026-07-01", strawBurned: true })).toBe(5);
    expect(total({ income: "-200" })).toBe(10);
    expect(total({ water: "2026-10-01" })).toBe(5);
  });
  it("can reach 100 from records alone", () =>
    expect(total({
      soil: "2026-11-20", yield: 6.2, photos: "2026-12-28", fertiliser: 98,
      strawMethod: "2026-07-01", strawRecord: "2026-07-01", income: "2,000", water: "2026-10-01",
    })).toBe(100));
});

describe("scoreRecords", () => {
  const soil: SoilTest = { id: 1, sampleDate: "2026-06-01", lab: "", pH: 5, organicMatter: null, availableP: 20, exchangeableK: 0.3, reportName: null };
  const rec = (kind: KindId, data: RecordData): FieldRecord => ({ id: 1, kind, data });
  it("counts fertiliser only near the recommended nitrogen, and only with a soil test", () => {
    // 110.35 kg N/ha on 1.2 ha is 287.9 kg of urea.
    const urea = (kg: number) => [rec("fertiliser", { date: "2026-08-20", product: "urea", kg, areaHa: 1.2 })];
    expect(scoreRecords({ records: urea(288), soil, season: null }, null)).toMatchObject({ fertiliser: 100, fertiliserOff: null });
    expect(scoreRecords({ records: urea(400), soil, season: null }, null)).toMatchObject({ fertiliser: null, fertiliserOff: 139 });
    expect(scoreRecords({ records: urea(288), soil: null, season: null }, null)).toMatchObject({ fertiliser: null, fertiliserOff: null });
  });
  it("blocks hand ticks that the records contradict", () => {
    expect([...blockedByRecords(NO_RECORDS)]).toEqual([]);
    expect([...blockedByRecords({ ...NO_RECORDS, fertiliserOff: 139, strawBurned: true })]).toEqual(["fert-rate", "straw-recycle"]);
  });
  it("gives burned straw the record points but not the recycling points", () => {
    const burned = rec("straw", { date: "2026-07-01", method: "burned", tonnes: 5, decomposer: "no" });
    expect(scoreRecords({ records: [burned], soil: null, season: null }, null)).toMatchObject({ strawMethod: null, strawRecord: "2026-07-01", strawBurned: true });
  });
});

describe("findSeason", () => {
  const s = (seasonType: "main" | "off", year: number, yieldTHa: number | null) => ({ seasonType, year, yieldTHa });
  it("counts only the score card's own season", () => {
    expect(findSeason([s("main", 2025, 5), s("off", 2026, 6)])).toBeNull();
    expect(findSeason([s("main", 2025, 5), s("main", 2026, 6.3)])?.yieldTHa).toBe(6.3);
  });
  it("matches the season shown on the score card", () => {
    const type = seasonTypes.find((t) => t.id === currentSeason.seasonType)!.label.ms;
    expect(farmer.season.toLowerCase()).toBe(`${type.toLowerCase()} ${currentSeason.year}/${currentSeason.year + 1}`);
  });
});
