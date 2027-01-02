"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { isSignedIn, SESSION_COOKIE } from "@/lib/auth";
import { parseSeason, type FieldError } from "@/lib/crop";
import { readReport } from "@/lib/report";
import { getCropStore } from "@/lib/cropStore";
import { DEMO_PLOT_ID } from "@/data/crop";

export type SaveSeasonState = { status: "idle" | "saved" | "error"; errors: FieldError[]; failed?: boolean };

async function requireOfficer(): Promise<boolean> {
  const cookieStore = await cookies();
  return isSignedIn(cookieStore.get(SESSION_COOKIE)?.value);
}

const FIELDS = ["seasonType", "year", "sowingDate", "variety", "expectedHarvest", "yieldTHa"] as const;

export async function saveSeason(_prev: SaveSeasonState, formData: FormData): Promise<SaveSeasonState> {
  // Server Actions can be called directly, so check sign-in here too, not only in the proxy.
  if (!(await requireOfficer())) return { status: "error", errors: [], failed: true };

  const raw: Record<string, unknown> = {};
  for (const f of FIELDS) {
    const v = formData.get(f);
    raw[f] = typeof v === "string" ? v.slice(0, 40) : undefined;
  }
  const parsed = parseSeason(raw);
  const report = await readReport(formData.get("report"));
  if (!parsed.ok || report === "invalid") {
    return { status: "error", errors: [...(parsed.ok ? [] : parsed.errors), ...(report === "invalid" ? (["report"] as const) : [])] };
  }

  try {
    await getCropStore().save(DEMO_PLOT_ID, parsed.value, report);
  } catch (e) {
    console.error("saveSeason failed", e instanceof Error ? e.message : e);
    return { status: "error", errors: [], failed: true };
  }
  revalidatePath("/crop");
  revalidatePath("/"); // the score card counts this season's yield
  return { status: "saved", errors: [] };
}

export async function removeSeason(formData: FormData): Promise<void> {
  if (!(await requireOfficer())) return;
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) return;
  await getCropStore().remove(DEMO_PLOT_ID, id);
  revalidatePath("/crop");
  revalidatePath("/"); // the score card counts this season's yield
}
