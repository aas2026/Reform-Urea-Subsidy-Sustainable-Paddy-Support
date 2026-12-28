/**
 * Where photo cases are kept (ARCHITECTURE.md section 13.4). Server code only.
 * Neon table photo_cases when DATABASE_URL is set (photos as base64 JPEG in a
 * jsonb column, fine for a prototype), otherwise in memory.
 */
import { getSql } from "@/lib/db";
import type { AiStatus, PhotoCase, Reading } from "@/lib/photo";
import type { GrowthStage } from "@/data/photo";

export type NewCase = Omit<PhotoCase, "id" | "createdAt" | "status" | "officerDiagnosis" | "ipmAdvice">;

export type PhotoStore = {
  kind: "database" | "memory";
  /** Newest first. */
  list(plotId: string): Promise<PhotoCase[]>;
  /** Date of the newest case (YYYY-MM-DD, Malaysia), without loading any photos. */
  latestDate(plotId: string): Promise<string | null>;
  add(plotId: string, c: NewCase): Promise<void>;
  review(plotId: string, id: number, officerDiagnosis: string, ipmAdvice: string): Promise<void>;
  remove(plotId: string, id: number): Promise<void>;
};

export const CREATE_PHOTO_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS photo_cases (
  id                 serial PRIMARY KEY,
  plot_id            text        NOT NULL,
  created_at         timestamptz NOT NULL DEFAULT now(),
  growth_stage       text        NOT NULL,
  days_after_sowing  integer,
  note               text        NOT NULL DEFAULT '',
  photos             jsonb       NOT NULL,
  ai_status          text        NOT NULL CHECK (ai_status IN ('done', 'no_key', 'failed')),
  ai_reading         jsonb,
  status             text        NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reviewed')),
  officer_diagnosis  text        NOT NULL DEFAULT '',
  ipm_advice         text        NOT NULL DEFAULT '',
  reviewed_at        timestamptz
)`;

type Row = {
  id: number;
  created_at: string;
  growth_stage: GrowthStage;
  days_after_sowing: number | null;
  note: string;
  photos: { mime: string; data: string }[];
  ai_status: AiStatus;
  ai_reading: Reading | null;
  status: "new" | "reviewed";
  officer_diagnosis: string;
  ipm_advice: string;
};

const fromRow = (r: Row): PhotoCase => ({
  id: r.id,
  createdAt: r.created_at,
  growthStage: r.growth_stage,
  daysAfterSowing: r.days_after_sowing,
  note: r.note,
  photos: r.photos,
  aiStatus: r.ai_status,
  reading: r.ai_reading,
  status: r.status,
  officerDiagnosis: r.officer_diagnosis,
  ipmAdvice: r.ipm_advice,
});

function databaseStore(): PhotoStore {
  let ready: Promise<unknown> | undefined;
  const sql = () => getSql();
  const ensure = () => (ready ??= sql().query(CREATE_PHOTO_TABLE_SQL));
  return {
    kind: "database",
    async list(plotId) {
      await ensure();
      const rows = (await sql()`
        SELECT id, to_char(created_at AT TIME ZONE 'Asia/Kuala_Lumpur', 'YYYY-MM-DD HH24:MI') AS created_at,
               growth_stage, days_after_sowing, note, photos, ai_status, ai_reading, status, officer_diagnosis, ipm_advice
        FROM photo_cases WHERE plot_id = ${plotId} ORDER BY created_at DESC LIMIT 20`) as Row[];
      return rows.map(fromRow);
    },
    async latestDate(plotId) {
      await ensure();
      const rows = (await sql()`
        SELECT to_char(max(created_at) AT TIME ZONE 'Asia/Kuala_Lumpur', 'YYYY-MM-DD') AS latest
        FROM photo_cases WHERE plot_id = ${plotId}`) as { latest: string | null }[];
      return rows[0]?.latest ?? null;
    },
    async add(plotId, c) {
      await ensure();
      await sql()`
        INSERT INTO photo_cases (plot_id, growth_stage, days_after_sowing, note, photos, ai_status, ai_reading)
        VALUES (${plotId}, ${c.growthStage}, ${c.daysAfterSowing}, ${c.note}, ${JSON.stringify(c.photos)}::jsonb,
                ${c.aiStatus}, ${c.reading === null ? null : JSON.stringify(c.reading)}::jsonb)`;
    },
    async review(plotId, id, d, a) {
      await ensure();
      await sql()`
        UPDATE photo_cases SET officer_diagnosis = ${d}, ipm_advice = ${a}, status = 'reviewed', reviewed_at = now()
        WHERE plot_id = ${plotId} AND id = ${id}`;
    },
    async remove(plotId, id) {
      await ensure();
      await sql()`DELETE FROM photo_cases WHERE plot_id = ${plotId} AND id = ${id}`;
    },
  };
}

/** In-memory store; exported for tests. */
export function memoryPhotoStore(): PhotoStore {
  const rows = new Map<string, PhotoCase[]>();
  let nextId = 1;
  const stamp = () => new Date(Date.now() + 8 * 3_600_000).toISOString().slice(0, 16).replace("T", " ");
  return {
    kind: "memory",
    async list(plotId) {
      return [...(rows.get(plotId) ?? [])].sort((a, b) => b.id - a.id);
    },
    async latestDate(plotId) {
      return (await this.list(plotId))[0]?.createdAt.slice(0, 10) ?? null;
    },
    async add(plotId, c) {
      const row: PhotoCase = { ...c, id: nextId++, createdAt: stamp(), status: "new", officerDiagnosis: "", ipmAdvice: "" };
      rows.set(plotId, [...(rows.get(plotId) ?? []), row]);
    },
    async review(plotId, id, d, a) {
      rows.set(
        plotId,
        (rows.get(plotId) ?? []).map((x) => (x.id === id ? { ...x, officerDiagnosis: d, ipmAdvice: a, status: "reviewed" } : x)),
      );
    },
    async remove(plotId, id) {
      rows.set(plotId, (rows.get(plotId) ?? []).filter((x) => x.id !== id));
    },
  };
}

const holder = globalThis as typeof globalThis & { __mpfPhotoStore?: PhotoStore };

export function getPhotoStore(): PhotoStore {
  holder.__mpfPhotoStore ??= process.env.DATABASE_URL ? databaseStore() : memoryPhotoStore();
  return holder.__mpfPhotoStore;
}
