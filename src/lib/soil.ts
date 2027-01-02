/**
 * Soil test advice: fertiliser rate and liming (ARCHITECTURE.md section 13.3).
 * Pure functions; every rate comes from src/data/soil.ts, which is DRAFT.
 */

import {
  BAG_KG,
  baseNeed,
  classFactor,
  fertilisers,
  HA_PER_RELONG,
  inputLimits,
  limeBands,
  soilClasses,
  TARGET_PH,
  type Nutrient,
  type SoilClass,
} from "@/data/soil";
import { isIsoDate } from "@/lib/crop";

export type SoilTest = {
  id: number;
  /** ISO date, YYYY-MM-DD. */
  sampleDate: string;
  lab: string;
  pH: number;
  /** Organic matter, %; optional. */
  organicMatter: number | null;
  /** Available P, mg/kg. */
  availableP: number;
  /** Exchangeable K, cmol(+)/kg. */
  exchangeableK: number;
  /** File name of the attached lab report, if any. */
  reportName: string | null;
};

export type SoilTestInput = Omit<SoilTest, "id" | "reportName">;

export type SoilField = "sampleDate" | "lab" | "pH" | "organicMatter" | "availableP" | "exchangeableK" | "report";

export function classify(value: number, limits: { lowBelow: number; highFrom: number }): SoilClass {
  if (value < limits.lowBelow) return "low";
  if (value >= limits.highFrom) return "high";
  return "medium";
}

export type PhStatus = "low" | "target" | "high";

export function phStatus(pH: number): PhStatus {
  if (pH < TARGET_PH.min) return "low";
  if (pH > TARGET_PH.max) return "high";
  return "target";
}

/** GML in t/ha for a soil pH; 0 when pH is at or above the target minimum. */
export function limeRate(pH: number): number {
  for (const band of limeBands) if (pH < band.below) return band.tPerHa;
  return 0;
}

export type NutrientNeed = Record<Nutrient, number> & { pClass: SoilClass; kClass: SoilClass };

/** Nutrient need in kg/ha after adjusting P and K for the soil test class. */
export function nutrientNeed(test: Pick<SoilTest, "availableP" | "exchangeableK">): NutrientNeed {
  const pClass = classify(test.availableP, soilClasses.P);
  const kClass = classify(test.exchangeableK, soilClasses.K);
  return {
    N: baseNeed.N,
    P2O5: Math.round(baseNeed.P2O5 * classFactor[pClass]),
    K2O: Math.round(baseNeed.K2O * classFactor[kClass]),
    pClass,
    kClass,
  };
}

export type ProductLine = { id: keyof typeof fertilisers; kgPerHa: number; bagsPerHa: number; kgPerRelong: number };

const roundTo = (n: number, step: number) => Math.round(n / step) * step;

function line(id: keyof typeof fertilisers, kg: number): ProductLine {
  const kgPerHa = roundTo(kg, 5);
  return {
    id,
    kgPerHa,
    bagsPerHa: Math.round((kgPerHa / BAG_KG) * 10) / 10,
    kgPerRelong: Math.round(kgPerHa * HA_PER_RELONG),
  };
}

/**
 * Turns a nutrient need into products: compound fertiliser to cover P2O5,
 * then urea for the rest of N and MOP for the rest of K2O.
 */
export function productPlan(need: Record<Nutrient, number>): ProductLine[] {
  const c = fertilisers.compound;
  const compoundKg = need.P2O5 / c.P2O5;
  const ureaKg = Math.max(0, (need.N - compoundKg * c.N) / fertilisers.urea.N);
  const mopKg = Math.max(0, (need.K2O - compoundKg * c.K2O) / fertilisers.mop.K2O);
  return [line("compound", compoundKg), line("urea", ureaKg), line("mop", mopKg)];
}

export type SoilAdvice = {
  phStatus: PhStatus;
  limeTPerHa: number;
  need: NutrientNeed;
  products: ProductLine[];
};

export function soilAdvice(test: Pick<SoilTest, "pH" | "availableP" | "exchangeableK">): SoilAdvice {
  const need = nutrientNeed(test);
  return { phStatus: phStatus(test.pH), limeTPerHa: limeRate(test.pH), need, products: productPlan(need) };
}

function num(raw: unknown, limits: { min: number; max: number }, required: boolean): number | null | undefined {
  const s = typeof raw === "string" ? raw.trim() : raw;
  if (s === "" || s === undefined || s === null) return required ? undefined : null;
  const n = Number(s);
  if (!Number.isFinite(n) || n < limits.min || n > limits.max) return undefined;
  return Math.round(n * 100) / 100;
}

/** Checks and tidies form values. `undefined` from num() means invalid. */
export function parseSoilTest(raw: Record<string, unknown>):
  | { ok: true; value: SoilTestInput }
  | { ok: false; errors: SoilField[] } {
  const errors: SoilField[] = [];
  const sampleDate = raw.sampleDate;
  if (!isIsoDate(sampleDate)) errors.push("sampleDate");
  const lab = typeof raw.lab === "string" ? raw.lab.trim() : "";
  if (lab.length > 80) errors.push("lab");
  const pH = num(raw.pH, inputLimits.pH, true);
  if (pH === undefined) errors.push("pH");
  const organicMatter = num(raw.organicMatter, inputLimits.organicMatter, false);
  if (organicMatter === undefined) errors.push("organicMatter");
  const availableP = num(raw.availableP, inputLimits.availableP, true);
  if (availableP === undefined) errors.push("availableP");
  const exchangeableK = num(raw.exchangeableK, inputLimits.exchangeableK, true);
  if (exchangeableK === undefined) errors.push("exchangeableK");
  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      sampleDate: sampleDate as string,
      lab,
      pH: pH as number,
      organicMatter: organicMatter as number | null,
      availableP: availableP as number,
      exchangeableK: exchangeableK as number,
    },
  };
}
