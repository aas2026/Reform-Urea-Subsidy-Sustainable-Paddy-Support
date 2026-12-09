/**
 * Where soil test results are kept (ARCHITECTURE.md section 13.3). Server code only.
 * Same pattern as cropStore.ts: Neon table soil_tests when DATABASE_URL is set,
 * otherwise an in-memory list. Only the fictional demo plot is stored.
 */
import { getSql } from "@/lib/db";
import type { SoilTest, SoilTestInput } from "@/lib/soil";

export type SoilStore = {
  kind: "database" | "memory";
  /** Newest sample first. */
  list(plotId: string): Promise<SoilTest[]>;
  add(plotId: string, input: SoilTestInput): Promise<void>;
  remove(plotId: string, id: number): Promise<void>;
};

export const CREATE_SOIL_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS soil_tests (
  id               serial PRIMARY KEY,
  plot_id          text         NOT NULL,
  sample_date      date         NOT NULL,
  lab              text         NOT NULL DEFAULT '' CHECK (length(lab) <= 80),
  ph               numeric(4,2) NOT NULL CHECK (ph BETWEEN 3 AND 9),
  organic_matter   numeric(5,2)          CHECK (organic_matter BETWEEN 0 AND 80),
  available_p      numeric(6,2) NOT NULL CHECK (available_p BETWEEN 0 AND 500),
  exchangeable_k   numeric(5,2) NOT NULL CHECK (exchangeable_k BETWEEN 0 AND 10),
  created_at       timestamptz  NOT NULL DEFAULT now()
)`;

type Row = {
  id: number;
  sample_date: string;
  lab: string;
  ph: string;
  organic_matter: string | null;
  available_p: string;
  exchangeable_k: string;
};

const fromRow = (r: Row): SoilTest => ({
  id: r.id,
  sampleDate: r.sample_date,
  lab: r.lab,
  pH: Number(r.ph),
  organicMatter: r.organic_matter === null ? null : Number(r.organic_matter),
  availableP: Number(r.available_p),
  exchangeableK: Number(r.exchangeable_k),
});

function databaseStore(): SoilStore {
  let ready: Promise<unknown> | undefined;
  const sql = () => getSql();
  const ensure = () => (ready ??= sql().query(CREATE_SOIL_TABLE_SQL));
  return {
    kind: "database",
    async list(plotId) {
      await ensure();
      const rows = (await sql()`
        SELECT id, to_char(sample_date, 'YYYY-MM-DD') AS sample_date, lab, ph, organic_matter, available_p, exchangeable_k
        FROM soil_tests WHERE plot_id = ${plotId} ORDER BY sample_date DESC, id DESC`) as Row[];
      return rows.map(fromRow);
    },
    async add(plotId, t) {
      await ensure();
      await sql()`
        INSERT INTO soil_tests (plot_id, sample_date, lab, ph, organic_matter, available_p, exchangeable_k)
        VALUES (${plotId}, ${t.sampleDate}, ${t.lab}, ${t.pH}, ${t.organicMatter}, ${t.availableP}, ${t.exchangeableK})`;
    },
    async remove(plotId, id) {
      await ensure();
      await sql()`DELETE FROM soil_tests WHERE plot_id = ${plotId} AND id = ${id}`;
    },
  };
}

/** In-memory store; exported for tests. */
export function memorySoilStore(): SoilStore {
  const rows = new Map<string, SoilTest[]>();
  let nextId = 1;
  return {
    kind: "memory",
    async list(plotId) {
      return [...(rows.get(plotId) ?? [])].sort(
        (a, b) => b.sampleDate.localeCompare(a.sampleDate) || b.id - a.id,
      );
    },
    async add(plotId, t) {
      rows.set(plotId, [...(rows.get(plotId) ?? []), { ...t, id: nextId++ }]);
    },
    async remove(plotId, id) {
      rows.set(plotId, (rows.get(plotId) ?? []).filter((x) => x.id !== id));
    },
  };
}

// Shared across module copies in one server, as in cropStore.ts.
const holder = globalThis as typeof globalThis & { __mpfSoilStore?: SoilStore };

export function getSoilStore(): SoilStore {
  holder.__mpfSoilStore ??= process.env.DATABASE_URL ? databaseStore() : memorySoilStore();
  return holder.__mpfSoilStore;
}
