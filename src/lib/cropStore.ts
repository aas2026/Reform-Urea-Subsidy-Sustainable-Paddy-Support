/**
 * Where crop records are kept (ARCHITECTURE.md section 13.2). Server code only.
 *
 * - With DATABASE_URL set: the Neon table crop_seasons (created on first use).
 * - Without it (CI browser tests, a laptop with no .env): an in-memory list that
 *   is lost when the server restarts. The page says "not saved" in that case.
 *
 * Every record belongs to the fictional demo plot; no personal data is stored.
 */
import { getSql } from "@/lib/db";
import type { ReportFile } from "@/lib/report";
import type { Season, SeasonInput } from "@/lib/crop";
import type { SeasonType } from "@/data/crop";

export type CropStore = {
  kind: "database" | "memory";
  list(plotId: string): Promise<Season[]>;
  /**
   * Adds the season, or replaces the one with the same plot, season type and year.
   * Replacing without a new report keeps the report already attached.
   */
  save(plotId: string, input: SeasonInput, report?: ReportFile | null): Promise<void>;
  report(plotId: string, id: number): Promise<ReportFile | null>;
  remove(plotId: string, id: number): Promise<void>;
};

type Row = {
  id: number;
  season_type: SeasonType;
  year: number;
  sowing_date: string;
  variety: string;
  expected_harvest: string;
  yield_t_ha: string | null;
  report_name: string | null;
};

export const CREATE_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS crop_seasons (
  id               serial PRIMARY KEY,
  plot_id          text        NOT NULL,
  season_type      text        NOT NULL CHECK (season_type IN ('main', 'off')),
  year             integer     NOT NULL CHECK (year BETWEEN 2000 AND 2100),
  sowing_date      date        NOT NULL,
  variety          text        NOT NULL,
  expected_harvest date        NOT NULL,
  yield_t_ha       numeric(5,2)         CHECK (yield_t_ha >= 0 AND yield_t_ha <= 15),
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (plot_id, season_type, year)
)`;

/** Added after the table first shipped; safe to run on every start. */
export const ADD_CROP_REPORT_SQL = `
ALTER TABLE crop_seasons
  ADD COLUMN IF NOT EXISTS report_name text,
  ADD COLUMN IF NOT EXISTS report_mime text,
  ADD COLUMN IF NOT EXISTS report_data text`;

function fromRow(r: Row): Season {
  return {
    id: r.id,
    seasonType: r.season_type,
    year: r.year,
    sowingDate: r.sowing_date,
    variety: r.variety,
    expectedHarvest: r.expected_harvest,
    yieldTHa: r.yield_t_ha === null ? null : Number(r.yield_t_ha),
    reportName: r.report_name,
  };
}

function databaseStore(): CropStore {
  let ready: Promise<unknown> | undefined;
  const sql = () => getSql();
  const ensure = () => (ready ??= sql().query(CREATE_TABLE_SQL).then(() => sql().query(ADD_CROP_REPORT_SQL)));

  return {
    kind: "database",
    async list(plotId) {
      await ensure();
      const rows = (await sql()`
        SELECT id, season_type, year, to_char(sowing_date, 'YYYY-MM-DD') AS sowing_date, variety,
               to_char(expected_harvest, 'YYYY-MM-DD') AS expected_harvest, yield_t_ha, report_name
        FROM crop_seasons WHERE plot_id = ${plotId} ORDER BY sowing_date`) as Row[];
      return rows.map(fromRow);
    },
    async save(plotId, s, report = null) {
      await ensure();
      await sql()`
        INSERT INTO crop_seasons (plot_id, season_type, year, sowing_date, variety, expected_harvest, yield_t_ha,
                                  report_name, report_mime, report_data)
        VALUES (${plotId}, ${s.seasonType}, ${s.year}, ${s.sowingDate}, ${s.variety}, ${s.expectedHarvest}, ${s.yieldTHa},
                ${report?.name ?? null}, ${report?.mime ?? null}, ${report?.data ?? null})
        ON CONFLICT (plot_id, season_type, year) DO UPDATE SET
          sowing_date = EXCLUDED.sowing_date, variety = EXCLUDED.variety,
          expected_harvest = EXCLUDED.expected_harvest, yield_t_ha = EXCLUDED.yield_t_ha,
          report_name = CASE WHEN EXCLUDED.report_data IS NULL THEN crop_seasons.report_name ELSE EXCLUDED.report_name END,
          report_mime = CASE WHEN EXCLUDED.report_data IS NULL THEN crop_seasons.report_mime ELSE EXCLUDED.report_mime END,
          report_data = COALESCE(EXCLUDED.report_data, crop_seasons.report_data),
          updated_at = now()`;
    },
    async report(plotId, id) {
      await ensure();
      const rows = (await sql()`
        SELECT report_name AS name, report_mime AS mime, report_data AS data
        FROM crop_seasons WHERE plot_id = ${plotId} AND id = ${id} AND report_data IS NOT NULL`) as ReportFile[];
      return rows[0] ?? null;
    },
    async remove(plotId, id) {
      await ensure();
      await sql()`DELETE FROM crop_seasons WHERE plot_id = ${plotId} AND id = ${id}`;
    },
  };
}

/** In-memory store; exported for tests. */
export function memoryStore(): CropStore {
  const rows = new Map<string, Season[]>();
  const reports = new Map<number, ReportFile>();
  let nextId = 1;
  return {
    kind: "memory",
    async list(plotId) {
      return [...(rows.get(plotId) ?? [])].sort((a, b) => a.sowingDate.localeCompare(b.sowingDate));
    },
    async save(plotId, s, report = null) {
      const list = rows.get(plotId) ?? [];
      const i = list.findIndex((x) => x.seasonType === s.seasonType && x.year === s.year);
      const id = i >= 0 ? list[i].id : nextId++;
      if (report) reports.set(id, report);
      const row = { ...s, id, reportName: reports.get(id)?.name ?? null };
      if (i >= 0) list[i] = row;
      else list.push(row);
      rows.set(plotId, list);
    },
    async report(plotId, id) {
      return (rows.get(plotId) ?? []).some((x) => x.id === id) ? (reports.get(id) ?? null) : null;
    },
    async remove(plotId, id) {
      reports.delete(id);
      rows.set(plotId, (rows.get(plotId) ?? []).filter((x) => x.id !== id));
    },
  };
}

// Kept on globalThis because Next.js can load this module more than once in one
// server (page and Server Action bundles); the memory store must be shared.
const holder = globalThis as typeof globalThis & { __mpfCropStore?: CropStore };

export function getCropStore(): CropStore {
  holder.__mpfCropStore ??= process.env.DATABASE_URL ? databaseStore() : memoryStore();
  return holder.__mpfCropStore;
}
