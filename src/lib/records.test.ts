import { describe, expect, it } from "vitest";
import { recordKinds, riceChecks } from "@/data/records";
import { findKind, parseRecord, sortRecords } from "./records";
import { memoryRecordStore } from "./recordStore";

const kind = (id: string) => findKind(id)!;
const fert = { date: "2026-08-20", product: "urea", kg: "96", areaHa: "1.2" };

describe("record kinds", () => {
  it("have unique ids, labels in both languages, and limits on every number", () => {
    expect(new Set(recordKinds.map((k) => k.id)).size).toBe(recordKinds.length);
    for (const k of recordKinds) {
      expect(new Set(k.fields.map((f) => f.id)).size).toBe(k.fields.length);
      for (const f of k.fields) {
        expect(f.label.en && f.label.ms).toBeTruthy();
        if (f.type === "number") expect(f.min!).toBeLessThan(f.max!);
        if (f.type === "select") expect(f.options!.length).toBeGreaterThan(1);
      }
    }
  });
});

describe("parseRecord", () => {
  it("accepts a good entry and ignores fields that were not asked", () => {
    const r = parseRecord(kind("fertiliser"), { ...fert, nPct: "99" });
    expect(r).toEqual({ ok: true, value: { date: "2026-08-20", product: "urea", kg: 96, areaHa: 1.2, nPct: null, pPct: null, kPct: null } });
  });
  it("refuses missing, impossible and unknown values", () => {
    expect(parseRecord(kind("fertiliser"), { date: "2026-02-30", product: "magic", kg: "-1", areaHa: "" }))
      .toEqual({ ok: false, errors: ["date", "product", "kg", "areaHa"] });
  });
  it("refuses an area larger than the plot", () =>
    expect(parseRecord(kind("fertiliser"), { ...fert, areaHa: "2" })).toEqual({ ok: false, errors: ["areaHa"] }));
  it("asks for the grade of another product", () =>
    expect(parseRecord(kind("fertiliser"), { ...fert, product: "other", nPct: "15" })).toEqual({ ok: false, errors: ["pPct", "kPct"] }));
  it("asks for a corrective action for each Rice Check that is not met", () => {
    const all = Object.fromEntries(riceChecks.map((c) => [c.id, "yes"]));
    expect(parseRecord(kind("rice_check"), all).ok).toBe(true);
    expect(parseRecord(kind("rice_check"), { ...all, c6: "no" })).toEqual({ ok: false, errors: ["c6_action"] });
    expect(parseRecord(kind("rice_check"), { ...all, c6: "no", c6_action: "Repair the outlet" }).ok).toBe(true);
  });
});

describe("memory record store", () => {
  const main = { seasonType: "main", year: 2026 } as const;
  it("replaces single records, adds to logs, and keeps seasons and plots apart", async () => {
    const store = memoryRecordStore();
    await store.save("A", main, kind("straw"), { method: "burned" });
    await store.save("A", main, kind("straw"), { method: "baled" });
    await store.save("A", main, kind("water_level"), { date: "2026-09-01" });
    await store.save("A", main, kind("water_level"), { date: "2026-09-09" });
    await store.save("A", { seasonType: "off", year: 2026 }, kind("straw"), { method: "burned" });
    const list = await store.list("A", main);
    expect(list.filter((r) => r.kind === "straw").map((r) => r.data.method)).toEqual(["baled"]);
    expect(list.filter((r) => r.kind === "water_level").map((r) => r.data.date)).toEqual(["2026-09-09", "2026-09-01"]);
    await store.remove("B", list[0].id);
    expect(await store.list("A", main)).toHaveLength(3);
    await store.remove("A", list[0].id);
    expect(await store.list("A", main)).toHaveLength(2);
  });
  it("sorts newest first", () =>
    expect(sortRecords([
      { id: 1, kind: "scouting", data: { date: "2026-09-01" } },
      { id: 2, kind: "scouting", data: { date: "2026-09-01" } },
      { id: 3, kind: "scouting", data: { date: "2026-08-01" } },
    ]).map((r) => r.id)).toEqual([2, 1, 3]));
});
