/**
 * Plant and root photo cases (ARCHITECTURE.md section 13.4).
 *
 * The AI reading is a first look only. The extension officer (pegawai)
 * confirms it and writes the integrated pest management (IPM) advice. The AI
 * is told never to name a pesticide product or dose.
 */
import type { Bilingual } from "@/i18n/dictionary";

/** Model used for the first reading. Needs ANTHROPIC_API_KEY in Vercel. */
export const PHOTO_MODEL = "claude-opus-5-5";

export const MAX_PHOTOS = 4;
/** After resizing in the browser, per photo. */
export const MAX_PHOTO_BYTES = 700_000;
/** Longest side the browser resizes photos to, in pixels. */
export const RESIZE_TO_PX = 1280;
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export type GrowthStage = "seedling" | "tillering" | "panicle" | "flowering" | "ripening";

export const growthStages: { id: GrowthStage; label: Bilingual }[] = [
  { id: "seedling", label: { en: "Seedling", ms: "Anak benih" } },
  { id: "tillering", label: { en: "Tillering", ms: "Pengeluaran anak" } },
  { id: "panicle", label: { en: "Panicle initiation", ms: "Pembentukan tangkai" } },
  { id: "flowering", label: { en: "Flowering", ms: "Berbunga" } },
  { id: "ripening", label: { en: "Ripening", ms: "Masak" } },
];

export type ProblemCategory = "nutrient" | "pest" | "disease" | "water_or_soil" | "other";

export const problemCategories: { id: ProblemCategory; label: Bilingual }[] = [
  { id: "nutrient", label: { en: "Nutrient deficiency", ms: "Kekurangan nutrien" } },
  { id: "pest", label: { en: "Pest", ms: "Perosak" } },
  { id: "disease", label: { en: "Disease", ms: "Penyakit" } },
  { id: "water_or_soil", label: { en: "Water or soil", ms: "Air atau tanah" } },
  { id: "other", label: { en: "Other", ms: "Lain-lain" } },
];

export const NOTE_MAX = 300;
export const REVIEW_MAX = 1500;
