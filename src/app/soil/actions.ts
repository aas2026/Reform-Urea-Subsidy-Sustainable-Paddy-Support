"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { isSignedIn, SESSION_COOKIE } from "@/lib/auth";
import { parseSoilTest, type SoilField } from "@/lib/soil";
import { readReport } from "@/lib/report";
import { getSoilStore } from "@/lib/soilStore";
import { DEMO_PLOT_ID } from "@/data/crop";

export type SaveSoilState = { status: "idle" | "saved" | "error"; errors: SoilField[]; failed?: boolean };

async function requireOfficer(): Promise<boolean> {
  const cookieStore = await cookies();
  return isSignedIn(cookieStore.get(SESSION_COOKIE)?.value);
}

const FIELDS = ["sampleDate", "lab", "pH", "organicMatter", "availableP", "exchangeableK"] as const;

export async function saveSoilTest(_prev: SaveSoilState, formData: FormData): Promise<SaveSoilState> {
  // Server Actions can be called directly, so check sign-in here too.
  if (!(await requireOfficer())) return { status: "error", errors: [], failed: true };
  const raw: Record<string, unknown> = {};
  for (const f of FIELDS) {
    const v = formData.get(f);
    raw[f] = typeof v === "string" ? v.slice(0, 100) : undefined;
  }
  const parsed = parseSoilTest(raw);
  const report = await readReport(formData.get("report"));
  if (!parsed.ok || report === "invalid") {
    return { status: "error", errors: [...(parsed.ok ? [] : parsed.errors), ...(report === "invalid" ? (["report"] as const) : [])] };
  }
  try {
    await getSoilStore().add(DEMO_PLOT_ID, parsed.value, report);
  } catch (e) {
    console.error("saveSoilTest failed", e instanceof Error ? e.message : e);
    return { status: "error", errors: [], failed: true };
  }
  revalidatePath("/soil");
  revalidatePath("/"); // the score card counts soil tests
  return { status: "saved", errors: [] };
}

export async function removeSoilTest(formData: FormData): Promise<void> {
  if (!(await requireOfficer())) return;
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) return;
  await getSoilStore().remove(DEMO_PLOT_ID, id);
  revalidatePath("/soil");
  revalidatePath("/"); // the score card counts soil tests
}
