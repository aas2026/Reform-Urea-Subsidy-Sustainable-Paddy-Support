/**
 * What the season's records add up to (ARCHITECTURE.md section 14.2): fertiliser
 * match, nitrogen efficiency, water, income and the greenhouse gas estimate.
 * Pure functions; every factor comes from src/data.
 */
import {
  AWD, DRAIN_BEFORE_HARVEST, DRYING_DAYS, FLOWERING_BEFORE_HARVEST, GHG, LCC, P_IN_P2O5, RATE_TOLERANCE_PCT, WATER_LIMITS,
} from "@/data/agronomy";
import { COST_FIELDS, RECYCLED_STRAW, riceChecks } from "@/data/records";
import { varieties } from "@/data/crop";
import { farmer } from "@/data/scorecard";
import { fertilisers, type FertiliserId, type Nutrient, type PlantingMethod } from "@/data/soil";
import { addDays, type Season } from "@/lib/crop";
import { latest, ofKind, type FieldRecord, type RecordData } from "@/lib/records";
import { nutrientsIn, plannedLines, type SoilTest } from "@/lib/soil";

export type SeasonData = {
  /** Newest first. */
  records: FieldRecord[];
  soil: SoilTest | null;
  /** The score card's own season on the crop page. */
  season: Season | null;
};

const n = (d: RecordData, f: string) => (d[f] as number | null) ?? 0;
const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
const grainKg = (d: SeasonData) => (d.season?.yieldTHa ? d.season.yieldTHa * 1000 : null);

// ---- Planting and harvest dates used by the other calculations

export function plantingInfo(d: SeasonData): { method: PlantingMethod; plantedOn: string | null; maturityDays: number; harvestOn: string | null } {
  const planting = latest(d.records, "planting");
  return {
    method: String(planting?.method ?? "direct").startsWith("transplant") ? "transplant" : "direct",
    plantedOn: (planting?.date as string | undefined) ?? d.season?.sowingDate ?? null,
    maturityDays: varieties.find((v) => v.id === d.season?.variety)?.days ?? 110,
    harvestOn: (latest(d.records, "harvest")?.date as string | undefined) ?? d.season?.expectedHarvest ?? null,
  };
}

// ---- Fertiliser

/** Nutrients in one fertiliser entry, kg. */
export function entryNutrients(d: RecordData): Record<Nutrient, number> {
  const kg = n(d, "kg");
  const f =
    d.product === "other"
      ? { N: n(d, "nPct") / 100, P2O5: n(d, "pPct") / 100, K2O: n(d, "kPct") / 100 }
      : fertilisers[d.product as FertiliserId];
  return { N: kg * f.N, P2O5: kg * f.P2O5, K2O: kg * f.K2O };
}

export type FertiliserSummary = {
  used: Record<Nutrient, number>;
  recommended: Record<Nutrient, number> | null;
  /** N used as a percentage of the recommendation. */
  pct: number | null;
  followed: boolean;
};

/** Season totals averaged over the whole plot, kg/ha, or null with no entries. */
export function fertiliserSummary(d: SeasonData): FertiliserSummary | null {
  const entries = ofKind(d.records, "fertiliser");
  if (entries.length === 0) return null;
  const used = { N: 0, P2O5: 0, K2O: 0 };
  for (const e of entries) {
    const x = entryNutrients(e.data);
    for (const k of ["N", "P2O5", "K2O"] as const) used[k] += x[k] / farmer.plotHa;
  }
  const recommended = d.soil && nutrientsIn(plannedLines(d.soil));
  const exact = recommended && (used.N / recommended.N) * 100;
  return {
    used,
    recommended,
    pct: exact && Math.round(exact),
    followed: exact !== null && Math.abs(exact - 100) <= RATE_TOLERANCE_PCT,
  };
}

/** Kg of grain per kg of nutrient; extra grain per kg N needs the check plot. */
export function nutrientEfficiency(d: SeasonData): { perKgN: number; perKgP: number | null; extraPerKgN: number | null } | null {
  const f = fertiliserSummary(d);
  const grain = grainKg(d);
  if (!f || !grain || f.used.N <= 0) return null;
  const check = latest(d.records, "n_check");
  return {
    perKgN: grain / f.used.N,
    perKgP: f.used.P2O5 > 0 ? grain / (f.used.P2O5 * P_IN_P2O5) : null,
    extraPerKgN: check ? (grain - n(check, "yieldTHa") * 1000) / f.used.N : null,
  };
}

export const leafAdvice = (d: RecordData): "apply" | "wait" => (n(d, "pale") >= LCC.leaves ? "apply" : "wait");

// ---- Water

type Level = { date: string; depth: number; event: string };
const levelsOldestFirst = (d: SeasonData): Level[] =>
  ofKind(d.records, "water_level")
    .map((r) => ({ date: r.data.date as string, depth: n(r.data, "depthCm"), event: String(r.data.event) }))
    .reverse();

/**
 * Dry spells before the final drain: water below the surface in readings at
 * least DRYING_DAYS apart. Only what the readings prove is counted.
 */
export function dryingEvents(d: SeasonData): number {
  let count = 0;
  let start: string | null = null;
  let counted = false;
  for (const l of levelsOldestFirst(d)) {
    if (l.event === "final_drain") break;
    if (l.depth >= 0) {
      start = null;
      counted = false;
      continue;
    }
    start ??= l.date;
    if (!counted && daysBetween(start, l.date) >= DRYING_DAYS) {
      count++;
      counted = true;
    }
  }
  return count;
}

export type WaterAdvice = "irrigate" | "keepFlooded" | "ok" | "drained";

/** What the newest reading calls for, by IRRI's safe alternate wetting and drying. */
export function waterAdvice(d: SeasonData): { advice: WaterAdvice; date: string; depth: number } | null {
  const last = levelsOldestFirst(d).at(-1);
  if (!last) return null;
  const f = floweringWindow(d);
  const flowering = f !== null && last.date >= f.from && last.date <= f.to;
  const advice =
    last.event === "final_drain" ? "drained"
    : flowering && last.depth < AWD.floodToCm ? "keepFlooded"
    : last.depth <= AWD.irrigateAtCm ? "irrigate"
    : "ok";
  return { advice, date: last.date, depth: last.depth };
}

/** One week either side of expected flowering, estimated back from harvest. */
export function floweringWindow(d: SeasonData): { from: string; to: string } | null {
  const h = d.season?.expectedHarvest;
  if (!h) return null;
  const mid = addDays(h, -FLOWERING_BEFORE_HARVEST);
  return { from: addDays(mid, -AWD.floweringDays), to: addDays(mid, AWD.floweringDays) };
}

export function drainWindow(d: SeasonData): { from: string; to: string } | null {
  const h = d.season?.expectedHarvest;
  return h ? { from: addDays(h, -DRAIN_BEFORE_HARVEST.from), to: addDays(h, -DRAIN_BEFORE_HARVEST.to) } : null;
}

/** Litres of irrigation and rain per kg of paddy. */
export function litresPerKg(d: SeasonData): number | null {
  const w = latest(d.records, "water_season");
  const grain = grainKg(d);
  // 1 mm over 1 ha is 10,000 litres.
  return w && grain ? ((n(w, "irrigationMm") + n(w, "rainMm")) * 10_000) / grain : null;
}

export type WaterIssue = "ph" | "ec" | "ammonia" | "look";
export function waterIssues(d: RecordData): WaterIssue[] {
  const L = WATER_LIMITS;
  return [
    ...(n(d, "ph") < L.ph.min || n(d, "ph") > L.ph.max ? (["ph"] as const) : []),
    ...(n(d, "ec") > L.riceEc ? (["ec"] as const) : []),
    ...(n(d, "ammoniacalN") > L.ammoniacalN ? (["ammonia"] as const) : []),
    ...(d.look === "smelly" ? (["look"] as const) : []),
  ];
}

// ---- Income

export type IncomeSummary = { revenue: number; subsidies: number; costs: number; net: number; netPerHa: number; costPerTonne: number | null };

export function incomeSummary(d: SeasonData): IncomeSummary | null {
  const i = latest(d.records, "income");
  if (!i) return null;
  const revenue = n(i, "tonnesSold") * n(i, "price") * (1 - n(i, "deductionPct") / 100);
  const subsidies = n(i, "subsidies");
  const costs = COST_FIELDS.reduce((sum, f) => sum + n(i, f), 0);
  const net = revenue + subsidies - costs;
  return {
    revenue, subsidies, costs, net,
    netPerHa: net / farmer.plotHa,
    costPerTonne: n(i, "tonnesSold") > 0 ? costs / n(i, "tonnesSold") : null,
  };
}

// ---- Rice Check and straw

export function riceCheckSummary(d: SeasonData): { passed: number; open: { id: string; action: string }[] } | null {
  const r = latest(d.records, "rice_check");
  if (!r) return null;
  const open = riceChecks.filter((c) => r[c.id] === "no").map((c) => ({ id: c.id, action: String(r[`${c.id}_action`] ?? "") }));
  return { passed: riceChecks.length - open.length, open };
}

export const isRecycled = (straw: RecordData) => RECYCLED_STRAW.includes(String(straw.method));

// ---- Greenhouse gas estimate

export type CarbonEstimate = {
  days: number;
  drying: number;
  /** kg CO2e/ha for the season, by source. */
  methane: number;
  nitrousOxide: number;
  urea: number;
  burning: number;
  total: number;
  /** kg CO2e per kg paddy, once there is a yield. */
  perKg: number | null;
  /** The same season if the field had stayed flooded. */
  floodedTotal: number;
  /** Saved by drying, after the uncertainty deduction: t CO2e for the plot. Potential only, never a credit. */
  potentialT: number;
  /** Records that were missing, so a standard assumption was used. */
  assumed: ("levels" | "preSeason" | "straw" | "fertiliser")[];
};

/** IPCC Tier 1 estimate, or null until the planting and harvest dates are known. */
export function carbonEstimate(d: SeasonData): CarbonEstimate | null {
  const { plantedOn, harvestOn } = plantingInfo(d);
  const days = plantedOn && harvestOn ? daysBetween(plantedOn, harvestOn) : 0;
  if (!plantedOn || days <= 0) return null;

  const water = latest(d.records, "water_season");
  const straw = latest(d.records, "straw");
  const fert = ofKind(d.records, "fertiliser");
  const drying = dryingEvents(d);

  let organic = 0;
  const strawTHa = straw ? n(straw, "tonnes") / farmer.plotHa : 0;
  if (straw && (straw.method === "incorporated" || straw.method === "surface")) {
    const early = daysBetween(straw.date as string, plantedOn) > GHG.strawEarlyDays;
    organic += strawTHa * (early ? GHG.organic.strawEarly : GHG.organic.strawLate);
  }
  for (const a of ofKind(d.records, "amendment")) {
    const factor = GHG.organic[a.data.material as "compost" | "manure" | "green_manure"];
    if (factor) organic += n(a.data, "tPerHa") * factor;
  }

  const pre = GHG.preSeason[(water?.preSeason as keyof typeof GHG.preSeason) ?? "short"];
  const flooded = GHG.baseCh4 * pre * (1 + organic) ** GHG.organicExponent * days * GHG.gwp.ch4;
  const methane = flooded * GHG.water[Math.min(drying, 2)];

  const nitrogen = fertiliserSummary(d)?.used.N ?? 0;
  const n2o = (factor: number) => nitrogen * factor * (44 / 28) * GHG.gwp.n2o;
  const nitrousOxide = n2o(drying > 0 ? GHG.n2o.drained : GHG.n2o.flooded);
  const ureaKg = fert.filter((e) => e.data.product === "urea").reduce((s, e) => s + n(e.data, "kg"), 0) / farmer.plotHa;
  const urea = ureaKg * GHG.ureaCo2;
  const burning =
    straw?.method === "burned"
      ? strawTHa * 1000 * GHG.burning.combustion * (GHG.burning.ch4 * GHG.gwp.ch4 + GHG.burning.n2o * GHG.gwp.n2o)
      : 0;

  const total = methane + nitrousOxide + urea + burning;
  const floodedTotal = flooded + n2o(GHG.n2o.flooded) + urea + burning;
  const grain = grainKg(d);
  return {
    days, drying, methane, nitrousOxide, urea, burning, total,
    perKg: grain ? total / grain : null,
    floodedTotal,
    potentialT: (Math.max(0, floodedTotal - total) * (1 - GHG.uncertainty) * farmer.plotHa) / 1000,
    assumed: [
      ...(ofKind(d.records, "water_level").length === 0 ? (["levels"] as const) : []),
      ...(water ? [] : (["preSeason"] as const)),
      ...(straw ? [] : (["straw"] as const)),
      ...(fert.length ? [] : (["fertiliser"] as const)),
    ],
  };
}
