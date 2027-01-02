/**
 * Which score card activities the saved records already prove
 * (ARCHITECTURE.md section 13.5). Pure functions: which record earns which
 * activity comes from `record` in src/data/scorecard.ts, and the points still
 * come only from score.ts.
 */
import { categories, currentSeason, type RecordSource } from "@/data/scorecard";
import type { Season } from "@/lib/crop";
import { formatNumber } from "@/lib/format";
import { fertiliserSummary, incomeSummary, isRecycled, type SeasonData } from "@/lib/indicators";
import { latest } from "@/lib/records";

/** The value shown beside each activity when its record counts, or null when it does not. */
export type ScoreRecords = {
  /** Sample date of the latest soil test, YYYY-MM-DD. */
  soil: string | null;
  /** Yield of the score card's own season, t/ha. */
  yield: number | null;
  /** When the latest plant photo case was sent, YYYY-MM-DD. */
  photos: string | null;
  /** N used as % of the recommendation, only when it is close enough to count. */
  fertiliser: number | null;
  /** Date straw was recycled; burned straw does not count. */
  strawMethod: string | null;
  /** Date of the straw record, whatever the method. */
  strawRecord: string | null;
  /** Net income, RM/ha. */
  income: string | null;
  /** Date of the latest water-quality check. */
  water: string | null;
  /** N used as % of the recommendation when it is too far off to count. */
  fertiliserOff: number | null;
  strawBurned: boolean;
};

export const NO_RECORDS: ScoreRecords = {
  soil: null, yield: null, photos: null, fertiliser: null, strawMethod: null, strawRecord: null, income: null, water: null,
  fertiliserOff: null, strawBurned: false,
};

/** Works out which records count towards the score card. */
export function scoreRecords(d: SeasonData, photos: string | null): ScoreRecords {
  const f = fertiliserSummary(d);
  const straw = latest(d.records, "straw");
  const income = incomeSummary(d);
  const strawDate = (straw?.date as string | undefined) ?? null;
  return {
    soil: d.soil?.sampleDate ?? null,
    yield: d.season?.yieldTHa ?? null,
    photos,
    fertiliser: f?.followed ? f.pct : null,
    fertiliserOff: f && !f.followed ? f.pct : null,
    strawMethod: straw && isRecycled(straw) ? strawDate : null,
    strawRecord: strawDate,
    strawBurned: straw?.method === "burned",
    income: income && formatNumber(income.netPerHa),
    water: (latest(d.records, "water_quality")?.date as string | undefined) ?? null,
  };
}

/** The score card's season on the crop page; other seasons do not count. */
export function findSeason<T extends Pick<Season, "seasonType" | "year">>(
  seasons: readonly T[],
  season: { seasonType: Season["seasonType"]; year: number } = currentSeason,
): T | null {
  return seasons.find((s) => s.seasonType === season.seasonType && s.year === season.year) ?? null;
}

const has = (records: ScoreRecords, source: RecordSource) => records[source] !== null;

/** IDs of the activities earned by saved records. */
export function earnedByRecords(records: ScoreRecords): Set<string> {
  return new Set(
    categories.flatMap((c) => c.activities.filter((a) => a.record && has(records, a.record)).map((a) => a.id)),
  );
}

/** Activities the records show were not met, so a hand tick cannot claim them. */
export function blockedByRecords(records: ScoreRecords): Set<string> {
  const blocked = (source: RecordSource) =>
    (source === "fertiliser" && records.fertiliserOff !== null) || (source === "strawMethod" && records.strawBurned);
  return new Set(categories.flatMap((c) => c.activities.filter((a) => a.record && blocked(a.record)).map((a) => a.id)));
}
