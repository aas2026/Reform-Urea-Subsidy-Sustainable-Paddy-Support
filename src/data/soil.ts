/**
 * Soil test advice configuration (ARCHITECTURE.md section 13.3).
 *
 * EVERY NUMBER IN THIS FILE IS A PLACEHOLDER. The MARDI/DOA tables for paddy
 * fertiliser rates, soil test classes and liming (pengapuran) have not been
 * supplied yet. While SOIL_RATES_DRAFT is true the page shows the results as
 * "draft, not confirmed with MARDI/DOA". Replace the values (and the `source`
 * notes) from the official tables, then set SOIL_RATES_DRAFT to false.
 *
 * Only the target pH band 5.3 to 6.1 comes from the capstone slide (the
 * baseline for IADA Seberang Perak).
 */

export const SOIL_RATES_DRAFT = true;

export type Nutrient = "N" | "P2O5" | "K2O";

/** Base nutrient need for paddy, kg/ha per season. PLACEHOLDER. */
export const baseNeed: Record<Nutrient, number> = { N: 120, P2O5: 60, K2O: 60 };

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

/** Multiplier on the base P2O5 or K2O need for each soil class. PLACEHOLDER. */
export const classFactor: Record<SoilClass, number> = { low: 1.5, medium: 1, high: 0.5 };

/** Target soil pH from the capstone slide. */
export const TARGET_PH = { min: 5.3, max: 6.1 } as const;

/**
 * Liming (ground magnesium limestone, GML) by pH band, lowest pH first.
 * A pH below `below` gets `tPerHa`. pH at or above the target minimum gets
 * none. PLACEHOLDER rates.
 */
export const limeBands: { below: number; tPerHa: number }[] = [
  { below: 4.5, tPerHa: 3 },
  { below: 5.0, tPerHa: 2 },
  { below: TARGET_PH.min, tPerHa: 1 },
];

/** Fertilisers the advice is expressed in, with nutrient content (fraction of product weight). */
export const fertilisers = {
  /** Subsidy compound fertiliser grade. PLACEHOLDER: confirm the current scheme's grade. */
  compound: { name: "NPK 17.5:15.5:10", N: 0.175, P2O5: 0.155, K2O: 0.1 },
  urea: { name: "Urea (46% N)", N: 0.46, P2O5: 0, K2O: 0 },
  mop: { name: "MOP (60% K₂O)", N: 0, P2O5: 0, K2O: 0.6 },
} as const;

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
