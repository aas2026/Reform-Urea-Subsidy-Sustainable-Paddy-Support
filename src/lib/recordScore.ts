/**
 * Which score card activities the saved records already prove
 * (ARCHITECTURE.md section 13.5). Pure functions: which record earns which
 * activity comes from `record` in src/data/scorecard.ts, and the points still
 * come only from score.ts.
 */
import { categories, currentSeason, type RecordSource } from "@/data/scorecard";
import type { Season } from "@/lib/crop";

/** Newest record of each kind that counts, or null when there is none. */
export type ScoreRecords = {
  /** Sample date of the latest soil test, YYYY-MM-DD. */
  soil: string | null;
  /** Yield of the score card's own season, t/ha. */
  yield: number | null;
  /** When the latest plant photo case was sent, YYYY-MM-DD. */
  photos: string | null;
};

export const NO_RECORDS: ScoreRecords = { soil: null, yield: null, photos: null };

/** The yield recorded for the score card's season; other seasons do not count. */
export function currentSeasonYield(
  seasons: readonly Pick<Season, "seasonType" | "year" | "yieldTHa">[],
  season: { seasonType: Season["seasonType"]; year: number } = currentSeason,
): number | null {
  return seasons.find((s) => s.seasonType === season.seasonType && s.year === season.year)?.yieldTHa ?? null;
}

const has = (records: ScoreRecords, source: RecordSource) => records[source] !== null;

/** IDs of the activities earned by saved records. */
export function earnedByRecords(records: ScoreRecords): Set<string> {
  return new Set(
    categories.flatMap((c) => c.activities.filter((a) => a.record && has(records, a.record)).map((a) => a.id)),
  );
}
