/**
 * Pure functions for crop records and yield comparison (ARCHITECTURE.md
 * section 13). No database, no page code: they take plain values and return
 * plain values, so they are easy to test.
 */

import {
  varieties,
  YEAR_MAX,
  YEAR_MIN,
  YIELD_MAX,
  YIELD_MIN,
  type SeasonType,
} from "@/data/crop";

export type Season = {
  id: number;
  seasonType: SeasonType;
  year: number;
  /** ISO date, YYYY-MM-DD. */
  sowingDate: string;
  variety: string;
  /** ISO date, YYYY-MM-DD. */
  expectedHarvest: string;
  /** Tonnes per hectare, or null if not harvested yet. */
  yieldTHa: number | null;
  /** File name of the attached report, if any. */
  reportName: string | null;
};

export type SeasonInput = Omit<Season, "id" | "reportName">;

export type FieldError =
  | "seasonType"
  | "year"
  | "sowingDate"
  | "variety"
  | "expectedHarvest"
  | "harvestBeforeSowing"
  | "yield"
  | "report";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** True for a real calendar date written YYYY-MM-DD. */
export function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !ISO_DATE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

/** Adds whole days to an ISO date (UTC, so no time-zone drift). */
export function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Expected harvest date from sowing date and variety, or null if either is missing. */
export function expectedHarvestDate(sowingDate: string, varietyId: string): string | null {
  const variety = varieties.find((v) => v.id === varietyId);
  if (!variety || !isIsoDate(sowingDate)) return null;
  return addDays(sowingDate, variety.days);
}

/**
 * Checks and tidies form values. Returns either a clean SeasonInput or the
 * list of fields that are wrong. Yield may be blank (not harvested yet).
 */
export function parseSeason(raw: Record<string, unknown>):
  | { ok: true; value: SeasonInput }
  | { ok: false; errors: FieldError[] } {
  const errors: FieldError[] = [];

  const seasonType = raw.seasonType;
  if (seasonType !== "main" && seasonType !== "off") errors.push("seasonType");

  const year = Number(raw.year);
  if (!Number.isInteger(year) || year < YEAR_MIN || year > YEAR_MAX) errors.push("year");

  const sowingDate = raw.sowingDate;
  if (!isIsoDate(sowingDate)) errors.push("sowingDate");

  const variety = raw.variety;
  if (typeof variety !== "string" || !varieties.some((v) => v.id === variety)) errors.push("variety");

  let expectedHarvest = raw.expectedHarvest;
  if (expectedHarvest === "" || expectedHarvest === undefined || expectedHarvest === null) {
    expectedHarvest =
      typeof sowingDate === "string" && typeof variety === "string"
        ? expectedHarvestDate(sowingDate, variety)
        : null;
  }
  if (!isIsoDate(expectedHarvest)) {
    errors.push("expectedHarvest");
  } else if (isIsoDate(sowingDate) && expectedHarvest <= sowingDate) {
    errors.push("harvestBeforeSowing");
  }

  let yieldTHa: number | null = null;
  const rawYield = typeof raw.yieldTHa === "string" ? raw.yieldTHa.trim() : raw.yieldTHa;
  if (rawYield !== "" && rawYield !== undefined && rawYield !== null) {
    const n = Number(rawYield);
    if (!Number.isFinite(n) || n < YIELD_MIN || n > YIELD_MAX) errors.push("yield");
    else yieldTHa = Math.round(n * 100) / 100;
  }

  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      seasonType: seasonType as SeasonType,
      year,
      sowingDate: sowingDate as string,
      variety: variety as string,
      expectedHarvest: expectedHarvest as string,
      yieldTHa,
    },
  };
}

/** Seasons oldest first, by sowing date. */
export function sortSeasons<T extends Pick<Season, "sowingDate">>(seasons: readonly T[]): T[] {
  return [...seasons].sort((a, b) => a.sowingDate.localeCompare(b.sowingDate));
}

export type YieldChange = {
  direction: "up" | "down" | "same";
  /** Current minus previous, t/ha, rounded to 2 decimals. */
  diff: number;
  /** Percentage change from previous, rounded to 1 decimal; null if previous was 0. */
  percent: number | null;
  previous: Season;
  current: Season;
};

/**
 * Compares the two most recent seasons that have a yield recorded.
 * Returns null when fewer than two seasons have a yield.
 */
export function yieldChange(seasons: readonly Season[]): YieldChange | null {
  const withYield = sortSeasons(seasons).filter((s) => s.yieldTHa !== null);
  if (withYield.length < 2) return null;
  const previous = withYield[withYield.length - 2];
  const current = withYield[withYield.length - 1];
  const prev = previous.yieldTHa as number;
  const curr = current.yieldTHa as number;
  const diff = Math.round((curr - prev) * 100) / 100;
  const percent = prev === 0 ? null : Math.round(((curr - prev) / prev) * 1000) / 10;
  const direction = diff > 0 ? "up" : diff < 0 ? "down" : "same";
  return { direction, diff, percent, previous, current };
}
