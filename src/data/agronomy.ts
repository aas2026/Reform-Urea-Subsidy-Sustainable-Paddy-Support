/**
 * Factors behind the season calculations (ARCHITECTURE.md section 14).
 * Each group names its source. Values marked "judgement" are proposals for the
 * pilot team, not published limits.
 */

/** Total N within this distance of the recommendation counts as "followed". Judgement. */
export const RATE_TOLERANCE_PCT = 10;

/** Malaysia's Class IV (irrigation) limits, Interim National Water Quality Standards. */
export const WATER_LIMITS = {
  ph: { min: 5, max: 9 },
  ammoniacalN: 2.7,
  /** dS/m. Rice yield starts to fall here (UC Davis field-water study); the Class IV limit of 6 is too loose for paddy. */
  riceEc: 1.9,
} as const;

/** Seed, kg/ha (DOA Rice Check 2022). DOA gives no figure for hand transplanting here. */
export const SEED_RATE = { direct: { min: 120, max: 140 }, transplant_machine: { min: 80, max: 80 } } as const;

/** IRRI safe alternate wetting and drying. */
export const AWD = { irrigateAtCm: -15, floodToCm: 5, floweringDays: 7 } as const;
/** Flowering is about this many days before harvest (IRRI: 28 to 35 days from heading to harvest). */
export const FLOWERING_BEFORE_HARVEST = 30;
/** Final drainage, days before harvest (DOA Rice Check 2022). */
export const DRAIN_BEFORE_HARVEST = { from: 14, to: 10 } as const;

/** IRRI: apply N when this many of 10 leaves are below the critical colour. */
export const LCC = { leaves: 6, critical: { direct: 3, transplant: 3.5 } } as const;
/** IRRI aim in the tropics, kg extra grain per kg N. */
export const AGRONOMIC_EFFICIENCY = { min: 16.7, max: 25 } as const;
/** kg P in 1 kg P2O5. */
export const P_IN_P2O5 = 0.436;

/** Organic matter by cation exchange capacity, t/ha (DOA Rice Check 2022, Jadual 2). */
export function organicMatterRate(cec: number): string {
  return cec > 20 ? "0" : cec >= 10 ? "1–2" : "3–5";
}

/**
 * Greenhouse gas factors: IPCC 2019 Refinement, Tier 1, Southeast Asia.
 * An estimate for learning and planning, never a measurement or a credit.
 */
export const GHG = {
  /** kg CH4/ha/day, continuously flooded, no organic input. */
  baseCh4: 1.22,
  /** Water during the season: no drying, one drying, more than one. */
  water: [1, 0.71, 0.55],
  /** Water before the season. */
  preSeason: { short: 1, long: 0.89, flooded: 2.41 },
  /** Conversion factor for each organic input, by t/ha. */
  organic: { strawLate: 1, strawEarly: 0.19, compost: 0.17, manure: 0.21, green_manure: 0.45 },
  organicExponent: 0.59,
  /** Straw goes in "early" when more than this many days before planting. */
  strawEarlyDays: 30,
  /** kg N2O-N per kg fertiliser N: always flooded, drained at least once. */
  n2o: { flooded: 0.003, drained: 0.005 },
  /** kg CO2 per kg urea. */
  ureaCo2: 0.2 * (44 / 12),
  /** Open burning of rice straw: share burned, then kg gas per kg burned. */
  burning: { combustion: 0.8, ch4: 0.0027, n2o: 0.00007 },
  /** 100-year warming potentials, IPCC AR5. */
  gwp: { ch4: 28, n2o: 265 },
  /** Uncertainty deduction Gold Standard applies to results from default factors. */
  uncertainty: 0.15,
} as const;

/** A dry spell counts as a drying event when the water stays below the surface this many days. */
export const DRYING_DAYS = 3;
