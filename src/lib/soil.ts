/**
 * Soil test advice: fertiliser rate and liming (ARCHITECTURE.md section 13.3).
 * Pure functions; every rate comes from src/data/soil.ts.
 */

import {
  BAG_KG,
  fertilisers,
  HA_PER_RELONG,
  inputLimits,
  limeBands,
  schedule,
  scheduleDays,
  soilClasses,
  TARGET_PH,
  type FertiliserId,
  type Nutrient,
  type PlantingMethod,
  type ScheduleLine,
  type SoilClass,
} from "@/data/soil";
import { addDays, isIsoDate } from "@/lib/crop";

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

/** GML in t/ha for a soil pH; 0 at pH 5.0 or above. */
export function limeRate(pH: number): number {
  for (const band of limeBands) if (pH < band.below) return band.tPerHa;
  return 0;
}

export type NutrientNeed = Record<Nutrient, number> & { pClass: SoilClass; kClass: SoilClass };

/** DOA schedule lines for this soil, leaving out extra P or K the soil already has plenty of. */
export function plannedLines(test: Pick<SoilTest, "availableP" | "exchangeableK">): ScheduleLine[] {
  const high = {
    P: classify(test.availableP, soilClasses.P) === "high",
    K: classify(test.exchangeableK, soilClasses.K) === "high",
  };
  return schedule.filter((l) => !(l.skipIfHigh && high[l.skipIfHigh]));
}

/** kg of each nutrient in a list of products. */
export function nutrientsIn(lines: readonly { product: FertiliserId; kgPerHa: number }[]): Record<Nutrient, number> {
  const sum = { N: 0, P2O5: 0, K2O: 0 };
  for (const l of lines) {
    const f = fertilisers[l.product];
    sum.N += l.kgPerHa * f.N;
    sum.P2O5 += l.kgPerHa * f.P2O5;
    sum.K2O += l.kgPerHa * f.K2O;
  }
  return sum;
}

/** Nutrients the recommended schedule supplies, whole kg/ha. */
export function nutrientNeed(test: Pick<SoilTest, "availableP" | "exchangeableK">): NutrientNeed {
  const sum = nutrientsIn(plannedLines(test));
  return {
    N: Math.round(sum.N),
    P2O5: Math.round(sum.P2O5),
    K2O: Math.round(sum.K2O),
    pClass: classify(test.availableP, soilClasses.P),
    kClass: classify(test.exchangeableK, soilClasses.K),
  };
}

export type ProductLine = { id: FertiliserId; kgPerHa: number; bagsPerHa: number; kgPerRelong: number };

/** Season total of each product in the schedule. */
export function productPlan(lines: readonly ScheduleLine[]): ProductLine[] {
  const totals = new Map<FertiliserId, number>();
  for (const l of lines) totals.set(l.product, (totals.get(l.product) ?? 0) + l.kgPerHa);
  return [...totals].map(([id, kgPerHa]) => ({
    id,
    kgPerHa,
    bagsPerHa: Math.round((kgPerHa / BAG_KG) * 10) / 10,
    kgPerRelong: Math.round(kgPerHa * HA_PER_RELONG),
  }));
}

export type StageRow = ScheduleLine & { days: [number, number]; from: string | null; to: string | null };

/** The schedule with its day window, and dates when the planting date is known. */
export function stagePlan(
  lines: readonly ScheduleLine[],
  method: PlantingMethod,
  maturityDays: number,
  plantedOn: string | null,
): StageRow[] {
  const group = maturityDays <= 105 ? 0 : maturityDays <= 115 ? 1 : 2;
  return lines.map((l) => {
    const days = scheduleDays[method][l.stage][group];
    return { ...l, days, from: plantedOn && addDays(plantedOn, days[0]), to: plantedOn && addDays(plantedOn, days[1]) };
  });
}

export type SoilAdvice = {
  phStatus: PhStatus;
  limeTPerHa: number;
  need: NutrientNeed;
  products: ProductLine[];
};

export function soilAdvice(test: Pick<SoilTest, "pH" | "availableP" | "exchangeableK">): SoilAdvice {
  const need = nutrientNeed(test);
  return { phStatus: phStatus(test.pH), limeTPerHa: limeRate(test.pH), need, products: productPlan(plannedLines(test)) };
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
