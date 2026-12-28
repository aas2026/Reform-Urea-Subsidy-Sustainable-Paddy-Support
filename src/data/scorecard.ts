/**
 * Score card configuration.
 *
 * Category weights come from the capstone slide. Activity labels and points
 * are the proposed demo defaults from BRIEF.md (confirm with the pilot team
 * before field use). Rules:
 *   - Category weights must add up to 100.
 *   - The activity points inside each category must add up to that
 *     category's weight.
 * `npm test` checks both rules, so a typo will be caught.
 *
 * Names and labels are in English (en) and Bahasa Melayu (ms). The Malay
 * wording is a draft to check with the supervisor or an IADA officer.
 *
 * All farmer, plot and season details are fictional.
 */

import type { Bilingual } from "@/i18n/dictionary";
import type { SeasonType } from "@/data/crop";

export type Activity = {
  id: string;
  label: Bilingual;
  points: number;
  /** Saved record that earns this activity by itself (ARCHITECTURE.md section 13.5). */
  record?: RecordSource;
};

/** The saved record that earns an activity (src/lib/recordScore.ts). */
export type RecordSource = "soil" | "yield" | "photos" | "fertiliser" | "strawMethod" | "strawRecord" | "income" | "water";

export type Category = {
  id: string;
  name: Bilingual;
  weight: number;
  activities: Activity[];
  /**
   * Field guidance from the capstone slide (ARCHITECTURE.md section 4.1).
   * Shown under the category heading as text only: no checkbox, no points,
   * and never part of the score.
   */
  guidance?: Bilingual;
};

export type BandId = "strong" | "good" | "developing" | "starting";

export type RatingBand = {
  id: BandId;
  /** Lowest total (inclusive) that falls in this band. */
  min: number;
};

/**
 * Practice rating bands, highest first (ARCHITECTURE.md section 5.1).
 * Each band runs from its `min` up to one below the next band's `min`;
 * the top band runs to 100. Proposed demo defaults, to be confirmed with
 * the pilot team together with the activity points. Labels live in
 * src/i18n/dictionary.ts and describe practice, never eligibility.
 */
export const ratingBands: RatingBand[] = [
  { id: "strong", min: 80 },
  { id: "good", min: 60 },
  { id: "developing", min: 40 },
  { id: "starting", min: 0 },
];

export const DEMO_DEFAULTS = true; // set to false once the pilot team confirms the points

export const farmer = {
  name: "Encik Ahmad bin Ismail",
  farmerId: "SP-DEMO-0001",
  plotId: "SP-PLOT-B12",
  plotSize: "1.2 ha",
  /** The same area as a number, for amounts per hectare. */
  plotHa: 1.2,
  season: "Musim Utama 2026/2027",
  area: "IADA Seberang Perak",
};

/** `farmer.season` as the crop page stores it: only this season's yield counts. */
export const currentSeason: { seasonType: SeasonType; year: number } = { seasonType: "main", year: 2026 };

export const categories: Category[] = [
  {
    id: "soil-health",
    name: { en: "Soil health", ms: "Kesihatan tanah" },
    weight: 25,
    guidance: {
      en: "Target soil pH 5.3 to 6.1 (slide baseline for IADA Seberang Perak).",
      ms: "Sasaran pH tanah 5.3 hingga 6.1 (garis asas slaid bagi IADA Seberang Perak).",
    },
    activities: [
      {
        id: "soil-test",
        label: {
          en: "Complete a soil test",
          ms: "Jalankan ujian tanah",
        },
        points: 10,
        record: "soil",
      },
      {
        id: "soil-results",
        label: {
          en: "Record soil pH and nutrient results",
          ms: "Rekod keputusan pH dan nutrien tanah",
        },
        points: 15,
        record: "soil",
      },
    ],
  },
  {
    id: "fertiliser",
    name: { en: "Fertiliser efficiency", ms: "Kecekapan baja" },
    weight: 25,
    activities: [
      {
        id: "fert-recommendation",
        label: {
          en: "Record the soil-based fertiliser recommendation",
          ms: "Rekod cadangan baja berdasarkan ujian tanah",
        },
        points: 10,
        record: "soil",
      },
      {
        id: "fert-rate",
        label: {
          en: "Follow the recommended application rate",
          ms: "Ikut kadar pembajaan yang disyorkan",
        },
        points: 15,
        record: "fertiliser",
      },
    ],
  },
  {
    id: "straw",
    name: { en: "Straw recycling", ms: "Kitar semula jerami" },
    weight: 20,
    guidance: {
      en: "No open burning. Break down straw without burning.",
      ms: "Jangan bakar jerami secara terbuka. Uraikan jerami tanpa membakar.",
    },
    activities: [
      {
        id: "straw-recycle",
        label: {
          en: "Recycle paddy straw using an agreed method",
          ms: "Kitar semula jerami padi menggunakan kaedah yang dipersetujui",
        },
        points: 15,
        record: "strawMethod",
      },
      {
        id: "straw-record",
        label: {
          en: "Record the recycling method and quantity",
          ms: "Rekod kaedah dan kuantiti kitar semula",
        },
        points: 5,
        record: "strawRecord",
      },
    ],
  },
  {
    id: "outcomes",
    name: { en: "Farmer outcomes", ms: "Pencapaian petani" },
    weight: 20,
    activities: [
      {
        id: "yield",
        label: {
          en: "Record harvest yield in t/ha",
          ms: "Rekod hasil tuaian dalam t/ha",
        },
        points: 10,
        record: "yield",
      },
      {
        id: "income",
        label: {
          en: "Record farm income for the season",
          ms: "Rekod pendapatan ladang bagi musim ini",
        },
        points: 10,
        record: "income",
      },
    ],
  },
  {
    id: "environment",
    name: { en: "Environmental performance", ms: "Prestasi alam sekitar" },
    weight: 10,
    activities: [
      {
        id: "water-quality",
        label: {
          en: "Complete and record an agreed water-quality observation",
          ms: "Jalankan dan rekod pemerhatian kualiti air yang dipersetujui",
        },
        points: 5,
        record: "water",
      },
      {
        id: "biodiversity",
        label: {
          en: "Complete and record a field biodiversity observation",
          ms: "Jalankan dan rekod pemerhatian biodiversiti di sawah",
        },
        points: 5,
        record: "photos",
      },
    ],
  },
];
