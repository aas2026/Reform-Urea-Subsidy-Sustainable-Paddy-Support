import { describe, expect, it } from "vitest";
import { categories, currentSeason, farmer } from "@/data/scorecard";
import { seasonTypes } from "@/data/crop";
import { currentSeasonYield, earnedByRecords, NO_RECORDS } from "./recordScore";
import { totalScore } from "./score";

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
  it("gives 50 for all three; the rest are hand ticks", () =>
    expect(total({ soil: "2026-11-20", yield: 6.2, photos: "2026-12-28" })).toBe(50));
});

describe("currentSeasonYield", () => {
  const s = (seasonType: "main" | "off", year: number, yieldTHa: number | null) => ({ seasonType, year, yieldTHa });
  it("counts only the score card's own season", () => {
    expect(currentSeasonYield([s("main", 2025, 5), s("off", 2026, 6)])).toBeNull();
    expect(currentSeasonYield([s("main", 2025, 5), s("main", 2026, 6.3)])).toBe(6.3);
  });
  it("is null until the season is harvested", () => expect(currentSeasonYield([s("main", 2026, null)])).toBeNull());
  it("matches the season shown on the score card", () => {
    const type = seasonTypes.find((t) => t.id === currentSeason.seasonType)!.label.ms;
    expect(farmer.season.toLowerCase()).toBe(`${type.toLowerCase()} ${currentSeason.year}/${currentSeason.year + 1}`);
  });
});
