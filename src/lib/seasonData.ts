/** Reads everything recorded for the score card's season (ARCHITECTURE.md section 14). Server code only. */
import { currentSeason } from "@/data/scorecard";
import { DEMO_PLOT_ID } from "@/data/crop";
import { getCropStore } from "@/lib/cropStore";
import type { SeasonData } from "@/lib/indicators";
import { findSeason } from "@/lib/recordScore";
import { getRecordStore } from "@/lib/recordStore";
import { getSoilStore } from "@/lib/soilStore";

/** Null when the database cannot be read. */
export async function getSeasonData(): Promise<SeasonData | null> {
  try {
    const [records, tests, seasons] = await Promise.all([
      getRecordStore().list(DEMO_PLOT_ID, currentSeason),
      getSoilStore().list(DEMO_PLOT_ID),
      getCropStore().list(DEMO_PLOT_ID),
    ]);
    return { records, soil: tests[0] ?? null, season: findSeason(seasons) };
  } catch (e) {
    console.error("season data failed", e instanceof Error ? e.message : e);
    return null;
  }
}
