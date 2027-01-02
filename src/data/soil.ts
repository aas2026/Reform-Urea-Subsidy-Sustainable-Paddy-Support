/**
 * Soil test advice configuration (ARCHITECTURE.md section 13.3).
 *
 * Lime and fertiliser rates are from Rice Check Padi 2022, Department of
 * Agriculture Malaysia (DOA), Jadual 1, 6 and 7, read from the online PDF:
 * https://www.doa.gov.my/doa/resources/aktiviti_sumber/sumber_awam/penerbitan/pakej_teknologi/padi/rice_check_padi_2022.pdf
 *
 * STILL PLACEHOLDERS: the low/medium/high limits for soil P and K, which the
 * DOA guide does not give. While SOIL_RATES_DRAFT is true the page says the
 * advice must be checked by an officer before field use.
 *
 * The target pH band 5.3 to 6.1 comes from the capstone slide (the baseline
 * for IADA Seberang Perak). DOA gives 5.5 to 6.5 as ideal.
 */

export const SOIL_RATES_DRAFT = true;

export type Nutrient = "N" | "P2O5" | "K2O";

export type SoilClass = "low" | "medium" | "high";

/**
 * Soil test classes. A value below `lowBelow` is low, at or above
 * `highFrom` is high, otherwise medium. PLACEHOLDER limits.
 */
export const soilClasses = {
  /** Available P, mg/kg (Bray II). */
  P: { lowBelow: 15, highFrom: 30 },
  /** Exchangeable K, cmol(+)/kg. */
  K: { lowBelow: 0.2, highFrom: 0.4 },
} as const;

/** Target soil pH from the capstone slide. */
export const TARGET_PH = { min: 5.3, max: 6.1 } as const;

/** DOA's ideal soil pH, shown beside the slide's target. */
export const DOA_PH = { min: 5.5, max: 6.5 } as const;

/**
 * Ground magnesium limestone (GML) by soil pH, lowest first (DOA Jadual 1).
 * A pH below `below` gets `tPerHa`; pH 5.0 or above gets none.
 */
export const limeBands: { below: number; tPerHa: number }[] = [
  { below: 3.51, tPerHa: 5 },
  { below: 4.5, tPerHa: 3 },
  { below: 5.0, tPerHa: 1 },
];

/** Fertilisers, with nutrient content (fraction of product weight). */
export const fertilisers = {
  compound: { name: "NPK 17.5:15.5:10", N: 0.175, P2O5: 0.155, K2O: 0.1 },
  compound17: { name: "NPK 17:20:10", N: 0.17, P2O5: 0.2, K2O: 0.1 },
  supplementary: { name: "NPK 17:3:25 + 2MgO", N: 0.17, P2O5: 0.03, K2O: 0.25 },
  urea: { name: "Urea (46% N)", N: 0.46, P2O5: 0, K2O: 0 },
  map: { name: "MAP 11:52", N: 0.11, P2O5: 0.52, K2O: 0 },
  mop: { name: "MOP (60% K₂O)", N: 0, P2O5: 0, K2O: 0.6 },
} as const;

export type FertiliserId = keyof typeof fertilisers;

export type ScheduleLine = {
  stage: 1 | 2 | 3 | 4;
  product: FertiliserId;
  kgPerHa: number;
  /** Left out when the soil test is already high in this nutrient. Judgement: DOA advises MAP and MOP for every field. */
  skipIfHigh?: "P" | "K";
};

/** DOA schedule per hectare, the same amounts for direct seeding and transplanting (Jadual 6 and 7). */
export const schedule: ScheduleLine[] = [
  { stage: 1, product: "compound", kgPerHa: 140 },
  { stage: 1, product: "map", kgPerHa: 55, skipIfHigh: "P" },
  { stage: 1, product: "mop", kgPerHa: 30, skipIfHigh: "K" },
  { stage: 2, product: "urea", kgPerHa: 80 },
  { stage: 3, product: "compound", kgPerHa: 100 },
  { stage: 3, product: "supplementary", kgPerHa: 100 },
  { stage: 4, product: "supplementary", kgPerHa: 50 },
];

export type PlantingMethod = "direct" | "transplant";

/** Days after sowing (direct) or transplanting, by stage, then by maturity: up to 105, up to 115, longer. */
export const scheduleDays: Record<PlantingMethod, Record<1 | 2 | 3 | 4, [number, number][]>> = {
  direct: {
    1: [[15, 20], [15, 20], [15, 20]],
    2: [[25, 30], [30, 35], [35, 40]],
    3: [[35, 45], [45, 55], [55, 60]],
    4: [[70, 80], [75, 85], [85, 90]],
  },
  transplant: {
    1: [[5, 7], [5, 7], [5, 7]],
    2: [[15, 20], [20, 25], [25, 30]],
    3: [[20, 30], [30, 40], [40, 50]],
    4: [[60, 65], [60, 70], [70, 80]],
  },
};

export const BAG_KG = 50;

/** One relong in hectares (about 0.71 acre). */
export const HA_PER_RELONG = 0.2878;

/** Limits the form accepts. */
export const inputLimits = {
  pH: { min: 3, max: 9 },
  organicMatter: { min: 0, max: 80 },
  availableP: { min: 0, max: 500 },
  exchangeableK: { min: 0, max: 10 },
} as const;
