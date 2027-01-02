import { describe, expect, it } from "vitest";
import { varieties } from "@/data/crop";
import { addDays, expectedHarvestDate, isIsoDate, parseSeason, sortSeasons, yieldChange, type Season } from "./crop";
import { memoryStore } from "./cropStore";

const season = (over: Partial<Season>): Season => ({
  id: 1,
  seasonType: "main",
  year: 2025,
  sowingDate: "2025-09-01",
  reportName: null,
  variety: "MR297",
  expectedHarvest: "2025-12-23",
  yieldTHa: 5,
  ...over,
});

describe("dates", () => {
  it("accepts only real YYYY-MM-DD dates", () => {
    expect(isIsoDate("2026-02-28")).toBe(true);
    expect(isIsoDate("2026-02-30")).toBe(false);
    expect(isIsoDate("28/02/2026")).toBe(false);
    expect(isIsoDate(20260228)).toBe(false);
  });

  it("adds days across months and leap years", () => {
    expect(addDays("2024-02-28", 1)).toBe("2024-02-29");
    expect(addDays("2026-12-01", 31)).toBe("2027-01-01");
  });

  it("works out the expected harvest from sowing date plus the variety's days", () => {
    const mr297 = varieties.find((v) => v.id === "MR297")!;
    expect(expectedHarvestDate("2026-09-01", "MR297")).toBe(addDays("2026-09-01", mr297.days));
    expect(expectedHarvestDate("2026-09-01", "NOPE")).toBeNull();
    expect(expectedHarvestDate("", "MR297")).toBeNull();
  });
});

describe("varieties", () => {
  it("have unique IDs and plausible days to harvest", () => {
    expect(new Set(varieties.map((v) => v.id)).size).toBe(varieties.length);
    for (const v of varieties) {
      expect(v.days).toBeGreaterThanOrEqual(90);
      expect(v.days).toBeLessThanOrEqual(130);
    }
  });
});

describe("parseSeason", () => {
  const good = { seasonType: "off", year: "2026", sowingDate: "2026-03-01", variety: "MR269", expectedHarvest: "", yieldTHa: "6.456" };

  it("accepts a complete season, filling the expected harvest and rounding yield", () => {
    const r = parseSeason(good);
    expect(r).toEqual({
      ok: true,
      value: {
        seasonType: "off", year: 2026, sowingDate: "2026-03-01", variety: "MR269",
        expectedHarvest: expectedHarvestDate("2026-03-01", "MR269"), yieldTHa: 6.46,
      },
    });
  });

  it("allows a blank yield for a season not harvested yet", () => {
    const r = parseSeason({ ...good, yieldTHa: "" });
    expect(r.ok && r.value.yieldTHa).toBeNull();
  });

  it("keeps an expected harvest the officer typed", () => {
    const r = parseSeason({ ...good, expectedHarvest: "2026-07-01" });
    expect(r.ok && r.value.expectedHarvest).toBe("2026-07-01");
  });

  it("lists every wrong field", () => {
    const r = parseSeason({ seasonType: "x", year: "1990", sowingDate: "nope", variety: "MR1", yieldTHa: "abc" });
    expect(r).toEqual({ ok: false, errors: ["seasonType", "year", "sowingDate", "variety", "expectedHarvest", "yield"] });
  });

  it("rejects a harvest on or before sowing and a yield out of range", () => {
    expect(parseSeason({ ...good, expectedHarvest: "2026-03-01" })).toEqual({ ok: false, errors: ["harvestBeforeSowing"] });
    expect(parseSeason({ ...good, yieldTHa: "16" })).toEqual({ ok: false, errors: ["yield"] });
    expect(parseSeason({ ...good, yieldTHa: "-1" })).toEqual({ ok: false, errors: ["yield"] });
  });
});

describe("yieldChange", () => {
  it("needs two seasons with a yield", () => {
    expect(yieldChange([])).toBeNull();
    expect(yieldChange([season({}), season({ id: 2, sowingDate: "2026-03-01", yieldTHa: null })])).toBeNull();
  });

  it("compares the two latest harvested seasons by sowing date, whatever the input order", () => {
    const seasons = [
      season({ id: 3, year: 2026, seasonType: "off", sowingDate: "2026-03-01", yieldTHa: 6.3 }),
      season({ id: 1, year: 2024, sowingDate: "2024-09-01", yieldTHa: 4 }),
      season({ id: 2, year: 2025, sowingDate: "2025-09-01", yieldTHa: 5.5 }),
      season({ id: 4, year: 2026, sowingDate: "2026-09-01", yieldTHa: null }),
    ];
    const c = yieldChange(seasons)!;
    expect(c.previous.id).toBe(2);
    expect(c.current.id).toBe(3);
    expect(c.direction).toBe("up");
    expect(c.diff).toBe(0.8);
    expect(c.percent).toBe(14.5);
  });

  it("reports down and same", () => {
    const down = yieldChange([season({ yieldTHa: 6 }), season({ id: 2, sowingDate: "2026-03-01", yieldTHa: 4.5 })])!;
    expect([down.direction, down.diff, down.percent]).toEqual(["down", -1.5, -25]);
    const same = yieldChange([season({ yieldTHa: 5 }), season({ id: 2, sowingDate: "2026-03-01", yieldTHa: 5 })])!;
    expect([same.direction, same.diff, same.percent]).toEqual(["same", 0, 0]);
  });

  it("gives no percentage when the previous yield was zero", () => {
    const c = yieldChange([season({ yieldTHa: 0 }), season({ id: 2, sowingDate: "2026-03-01", yieldTHa: 3 })])!;
    expect(c.percent).toBeNull();
  });

  it("sortSeasons does not change its input", () => {
    const input = [season({ sowingDate: "2026-01-01" }), season({ sowingDate: "2025-01-01" })];
    sortSeasons(input);
    expect(input[0].sowingDate).toBe("2026-01-01");
  });
});

describe("memory store", () => {
  it("adds, replaces the same season and year, and removes", async () => {
    const store = memoryStore();
    const { id: _id, ...input } = season({});
    void _id;
    await store.save("P1", input);
    await store.save("P1", { ...input, yieldTHa: 6 });
    await store.save("P2", input);
    const list = await store.list("P1");
    expect(list).toHaveLength(1);
    expect(list[0].yieldTHa).toBe(6);
    await store.remove("P1", list[0].id);
    expect(await store.list("P1")).toEqual([]);
    expect(await store.list("P2")).toHaveLength(1);
  });
});
