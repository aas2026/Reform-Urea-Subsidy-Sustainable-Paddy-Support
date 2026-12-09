/**
 * Crop record configuration (ARCHITECTURE.md section 13).
 *
 * Days from sowing to harvest are APPROXIMATE DRAFT values for direct-seeded
 * paddy, to be checked against MARDI's variety sheets before field use.
 * While VARIETY_DAYS_DRAFT is true the page says so beside the expected
 * harvest date. The farmer can always type their own expected harvest date.
 *
 * All farmer, plot and season details are fictional.
 */

import type { Bilingual } from "@/i18n/dictionary";

export const VARIETY_DAYS_DRAFT = true;

export type Variety = {
  id: string;
  name: string;
  /** Approximate days from sowing (tarikh menabur) to harvest. Draft. */
  days: number;
};

export const varieties: Variety[] = [
  { id: "MR219", name: "MR 219", days: 110 },
  { id: "MR220CL2", name: "MR 220 CL2", days: 110 },
  { id: "MR263", name: "MR 263", days: 100 },
  { id: "MR269", name: "MR 269", days: 108 },
  { id: "MR284", name: "MR 284", days: 113 },
  { id: "MR297", name: "MR 297", days: 113 },
  { id: "MR315", name: "MR 315", days: 115 },
  { id: "OTHER", name: "Other", days: 110 },
];

export type SeasonType = "main" | "off";

export const seasonTypes: { id: SeasonType; label: Bilingual }[] = [
  { id: "main", label: { en: "Main season", ms: "Musim utama" } },
  { id: "off", label: { en: "Off season", ms: "Musim luar" } },
];

/** Yield limits accepted by the form, in tonnes per hectare. */
export const YIELD_MIN = 0;
export const YIELD_MAX = 15;

/** Years the form offers. */
export const YEAR_MIN = 2015;
export const YEAR_MAX = 2035;

/** The fictional sample plot every crop record belongs to in this demo. */
export const DEMO_PLOT_ID = "SP-PLOT-B12";
