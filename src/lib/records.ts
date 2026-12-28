/** Checks and types for season records (ARCHITECTURE.md section 14). Pure functions. */
import { recordKinds, TEXT_MAX, type KindId, type RecordField, type RecordKind } from "@/data/records";
import { farmer } from "@/data/scorecard";
import { isIsoDate } from "@/lib/crop";

export type RecordData = Record<string, string | number | null>;
export type FieldRecord = { id: number; kind: KindId; data: RecordData };

export function findKind(id: unknown): RecordKind | undefined {
  return recordKinds.find((k) => k.id === id);
}

/** Whether a field is asked, given the answers so far. */
export const isAsked = (f: RecordField, answers: Record<string, unknown>) => !f.when || answers[f.when.field] === f.when.is;

/** Rules that involve more than one field; returns the fields at fault. */
function crossErrors(kind: KindId, d: RecordData): string[] {
  if (kind === "fertiliser" && (d.areaHa as number) > farmer.plotHa) return ["areaHa"];
  if (kind === "field_prep" && d.lastTillage && (d.lastTillage as string) < (d.date as string)) return ["lastTillage"];
  return [];
}

export function parseRecord(kind: RecordKind, raw: Record<string, unknown>):
  | { ok: true; value: RecordData }
  | { ok: false; errors: string[] } {
  const errors: string[] = [];
  const value: RecordData = {};
  for (const f of kind.fields) {
    const v = typeof raw[f.id] === "string" ? (raw[f.id] as string).trim() : "";
    value[f.id] = null;
    if (!isAsked(f, value)) continue;
    if (v === "") {
      if (f.required || f.when) errors.push(f.id);
      continue;
    }
    if (f.type === "number") {
      const n = Number(v);
      if (!Number.isFinite(n) || n < f.min! || n > f.max!) errors.push(f.id);
      else value[f.id] = f.step === 1 ? Math.round(n) : Math.round(n * 100) / 100;
    } else if (
      f.type === "date" ? !isIsoDate(v) : f.type === "select" ? !f.options!.some((o) => o.id === v) : v.length > TEXT_MAX
    ) {
      errors.push(f.id);
    } else {
      value[f.id] = v;
    }
  }
  if (errors.length === 0) errors.push(...crossErrors(kind.id, value));
  return errors.length > 0 ? { ok: false, errors } : { ok: true, value };
}

/** Newest first: by date where the record has one, then by the order saved. */
export function sortRecords(records: readonly FieldRecord[]): FieldRecord[] {
  return [...records].sort((a, b) => String(b.data.date ?? "").localeCompare(String(a.data.date ?? "")) || b.id - a.id);
}

export const ofKind = (records: readonly FieldRecord[], kind: KindId) => records.filter((r) => r.kind === kind);
/** The newest record of a kind, or null. `records` must be sorted newest first. */
export const latest = (records: readonly FieldRecord[], kind: KindId): RecordData | null =>
  records.find((r) => r.kind === kind)?.data ?? null;
