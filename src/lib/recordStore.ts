/**
 * Where season records are kept (ARCHITECTURE.md section 14). Server code only.
 * One Neon table, field_records, for every kind of record: the fields live in
 * a jsonb column that parseRecord() has already checked. In memory without
 * DATABASE_URL. Only the fictional demo plot is stored.
 */
import { getSql } from "@/lib/db";
import { sortRecords, type FieldRecord, type RecordData } from "@/lib/records";
import type { KindId, RecordKind } from "@/data/records";
import type { SeasonType } from "@/data/crop";

export type SeasonKey = { seasonType: SeasonType; year: number };

export type RecordStore = {
  kind: "database" | "memory";
  /** One season's records, newest first. */
  list(plotId: string, season: SeasonKey): Promise<FieldRecord[]>;
  /** Adds to a log, or replaces the season's one record. */
  save(plotId: string, season: SeasonKey, kind: RecordKind, data: RecordData): Promise<void>;
  remove(plotId: string, id: number): Promise<void>;
};

export const CREATE_RECORDS_SQL = `
CREATE TABLE IF NOT EXISTS field_records (
  id           serial PRIMARY KEY,
  plot_id      text        NOT NULL,
  season_type  text        NOT NULL CHECK (season_type IN ('main', 'off')),
  year         integer     NOT NULL CHECK (year BETWEEN 2000 AND 2100),
  kind         text        NOT NULL,
  single       boolean     NOT NULL,
  data         jsonb       NOT NULL,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
)`;

/** At most one record per season for the "single" kinds. */
export const CREATE_RECORDS_INDEX_SQL = `
CREATE UNIQUE INDEX IF NOT EXISTS field_records_single
  ON field_records (plot_id, season_type, year, kind) WHERE single`;

function databaseStore(): RecordStore {
  let ready: Promise<unknown> | undefined;
  const sql = () => getSql();
  const ensure = () => {
    ready ??= sql().query(CREATE_RECORDS_SQL).then(() => sql().query(CREATE_RECORDS_INDEX_SQL));
    // A failed start (for example a dropped connection) must not block later tries.
    ready.catch(() => (ready = undefined));
    return ready;
  };
  return {
    kind: "database",
    async list(plotId, s) {
      await ensure();
      const rows = (await sql()`
        SELECT id, kind, data FROM field_records
        WHERE plot_id = ${plotId} AND season_type = ${s.seasonType} AND year = ${s.year}`) as { id: number; kind: KindId; data: RecordData }[];
      return sortRecords(rows);
    },
    async save(plotId, s, kind, data) {
      await ensure();
      const json = JSON.stringify(data);
      await sql()`
        INSERT INTO field_records (plot_id, season_type, year, kind, single, data)
        VALUES (${plotId}, ${s.seasonType}, ${s.year}, ${kind.id}, ${kind.mode === "single"}, ${json}::jsonb)
        ON CONFLICT (plot_id, season_type, year, kind) WHERE single
        DO UPDATE SET data = EXCLUDED.data, updated_at = now()`;
    },
    async remove(plotId, id) {
      await ensure();
      await sql()`DELETE FROM field_records WHERE plot_id = ${plotId} AND id = ${id}`;
    },
  };
}

type MemoryRow = FieldRecord & { plotId: string; season: string };

/** In-memory store; exported for tests. */
export function memoryRecordStore(): RecordStore {
  let rows: MemoryRow[] = [];
  let nextId = 1;
  const key = (s: SeasonKey) => `${s.seasonType}-${s.year}`;
  return {
    kind: "memory",
    async list(plotId, s) {
      return sortRecords(rows.filter((r) => r.plotId === plotId && r.season === key(s)).map(({ id, kind, data }) => ({ id, kind, data })));
    },
    async save(plotId, s, kind, data) {
      const old = rows.find((r) => kind.mode === "single" && r.plotId === plotId && r.season === key(s) && r.kind === kind.id);
      if (old) old.data = data;
      else rows.push({ id: nextId++, kind: kind.id, data, plotId, season: key(s) });
    },
    async remove(plotId, id) {
      rows = rows.filter((r) => !(r.plotId === plotId && r.id === id));
    },
  };
}

// Shared across module copies in one server, as in cropStore.ts.
const holder = globalThis as typeof globalThis & { __mpfRecordStore?: RecordStore };

export function getRecordStore(): RecordStore {
  holder.__mpfRecordStore ??= process.env.DATABASE_URL ? databaseStore() : memoryRecordStore();
  return holder.__mpfRecordStore;
}
