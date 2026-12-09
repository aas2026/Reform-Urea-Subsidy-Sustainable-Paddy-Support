/**
 * Pure checks for photo cases and the AI first reading (ARCHITECTURE.md 13.4).
 */
import {
  growthStages,
  MAX_PHOTO_BYTES,
  MAX_PHOTOS,
  NOTE_MAX,
  PHOTO_TYPES,
  problemCategories,
  REVIEW_MAX,
  type GrowthStage,
  type ProblemCategory,
} from "@/data/photo";

export type Likelihood = "low" | "medium" | "high";

export type Problem = {
  category: ProblemCategory;
  name_en: string;
  name_ms: string;
  likelihood: Likelihood;
  signs_en: string;
  signs_ms: string;
};

export type Reading = {
  photo_quality: "good" | "poor";
  summary_en: string;
  summary_ms: string;
  problems: Problem[];
  check_in_field_en: string[];
  check_in_field_ms: string[];
};

export type AiStatus = "done" | "no_key" | "failed";

export type PhotoCase = {
  id: number;
  createdAt: string;
  growthStage: GrowthStage;
  daysAfterSowing: number | null;
  note: string;
  photos: { mime: string; data: string }[];
  aiStatus: AiStatus;
  reading: Reading | null;
  status: "new" | "reviewed";
  officerDiagnosis: string;
  ipmAdvice: string;
};

/** JSON schema given to the model as its output format. */
export const readingSchema = {
  type: "object",
  additionalProperties: false,
  required: ["photo_quality", "summary_en", "summary_ms", "problems", "check_in_field_en", "check_in_field_ms"],
  properties: {
    photo_quality: { type: "string", enum: ["good", "poor"] },
    summary_en: { type: "string" },
    summary_ms: { type: "string" },
    problems: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["category", "name_en", "name_ms", "likelihood", "signs_en", "signs_ms"],
        properties: {
          category: { type: "string", enum: problemCategories.map((c) => c.id) },
          name_en: { type: "string" },
          name_ms: { type: "string" },
          likelihood: { type: "string", enum: ["low", "medium", "high"] },
          signs_en: { type: "string" },
          signs_ms: { type: "string" },
        },
      },
    },
    check_in_field_en: { type: "array", items: { type: "string" } },
    check_in_field_ms: { type: "array", items: { type: "string" } },
  },
} as const;

const str = (v: unknown, max = 600) => (typeof v === "string" ? v.trim().slice(0, max) : null);
const strList = (v: unknown) =>
  Array.isArray(v) ? v.map((x) => str(x, 300)).filter((x): x is string => !!x).slice(0, 6) : null;

/** Validates the model's JSON; returns null if it does not fit the schema. */
export function parseReading(value: unknown): Reading | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  const quality = v.photo_quality === "good" || v.photo_quality === "poor" ? v.photo_quality : null;
  const summary_en = str(v.summary_en);
  const summary_ms = str(v.summary_ms);
  const check_en = strList(v.check_in_field_en);
  const check_ms = strList(v.check_in_field_ms);
  if (!quality || summary_en === null || summary_ms === null || !check_en || !check_ms || !Array.isArray(v.problems)) return null;
  const problems: Problem[] = [];
  for (const raw of v.problems.slice(0, 5)) {
    if (!raw || typeof raw !== "object") return null;
    const p = raw as Record<string, unknown>;
    const category = problemCategories.find((c) => c.id === p.category)?.id;
    const likelihood = p.likelihood === "low" || p.likelihood === "medium" || p.likelihood === "high" ? p.likelihood : null;
    const fields = [str(p.name_en, 120), str(p.name_ms, 120), str(p.signs_en), str(p.signs_ms)];
    if (!category || !likelihood || fields.some((f) => f === null)) return null;
    const [name_en, name_ms, signs_en, signs_ms] = fields as string[];
    problems.push({ category, likelihood, name_en, name_ms, signs_en, signs_ms });
  }
  return { photo_quality: quality, summary_en, summary_ms, problems, check_in_field_en: check_en, check_in_field_ms: check_ms };
}

export type CaseField = "growthStage" | "note" | "photos";

/** Checks a new case. Photos are already read into { mime, bytes }. */
export function parseCaseInput(raw: {
  growthStage: unknown;
  note: unknown;
  photos: { mime: string; size: number }[];
}): { ok: true; growthStage: GrowthStage; note: string } | { ok: false; errors: CaseField[] } {
  const errors: CaseField[] = [];
  const growthStage = growthStages.find((g) => g.id === raw.growthStage)?.id;
  if (!growthStage) errors.push("growthStage");
  const note = typeof raw.note === "string" ? raw.note.trim() : "";
  if (note.length > NOTE_MAX) errors.push("note");
  const okPhotos =
    raw.photos.length >= 1 &&
    raw.photos.length <= MAX_PHOTOS &&
    raw.photos.every((p) => (PHOTO_TYPES as readonly string[]).includes(p.mime) && p.size > 0 && p.size <= MAX_PHOTO_BYTES);
  if (!okPhotos) errors.push("photos");
  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, growthStage: growthStage as GrowthStage, note };
}

export type ReviewField = "officerDiagnosis" | "ipmAdvice";

export function parseReview(raw: { officerDiagnosis: unknown; ipmAdvice: unknown }):
  | { ok: true; officerDiagnosis: string; ipmAdvice: string }
  | { ok: false; errors: ReviewField[] } {
  const errors: ReviewField[] = [];
  const d = typeof raw.officerDiagnosis === "string" ? raw.officerDiagnosis.trim() : "";
  const a = typeof raw.ipmAdvice === "string" ? raw.ipmAdvice.trim() : "";
  if (!d || d.length > REVIEW_MAX) errors.push("officerDiagnosis");
  if (!a || a.length > REVIEW_MAX) errors.push("ipmAdvice");
  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, officerDiagnosis: d, ipmAdvice: a };
}

/** Whole days from sowing to a date (both ISO), or null. */
export function daysAfterSowing(sowingDate: string | null, today: string): number | null {
  if (!sowingDate) return null;
  const ms = Date.parse(`${today}T00:00:00Z`) - Date.parse(`${sowingDate}T00:00:00Z`);
  if (!Number.isFinite(ms) || ms < 0) return null;
  return Math.floor(ms / 86_400_000);
}
