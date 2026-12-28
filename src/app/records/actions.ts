"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { isSignedIn, SESSION_COOKIE } from "@/lib/auth";
import { findKind, parseRecord } from "@/lib/records";
import { getRecordStore } from "@/lib/recordStore";
import { DEMO_PLOT_ID } from "@/data/crop";
import { currentSeason } from "@/data/scorecard";
import { TEXT_MAX } from "@/data/records";

export type SaveRecordState = {
  status: "idle" | "saved" | "error";
  /** Goes up with every answer, so the form can start afresh. */
  turn: number;
  errors: string[];
  failed?: boolean;
  /** What was typed, given back when something is wrong. */
  values?: Record<string, string>;
};

async function requireOfficer(): Promise<boolean> {
  const cookieStore = await cookies();
  return isSignedIn(cookieStore.get(SESSION_COOKIE)?.value);
}

export async function saveRecord(prev: SaveRecordState, formData: FormData): Promise<SaveRecordState> {
  const turn = prev.turn + 1;
  const kind = findKind(formData.get("kind"));
  // Server Actions can be called directly, so check sign-in here too, not only in the proxy.
  if (!kind || !(await requireOfficer())) return { status: "error", turn, errors: [], failed: true };

  const values: Record<string, string> = {};
  for (const f of kind.fields) {
    const v = formData.get(f.id);
    // One character over the limit is enough for parseRecord to refuse it.
    if (typeof v === "string") values[f.id] = v.slice(0, TEXT_MAX + 1);
  }
  const parsed = parseRecord(kind, values);
  if (!parsed.ok) return { status: "error", turn, errors: parsed.errors, values };
  try {
    await getRecordStore().save(DEMO_PLOT_ID, currentSeason, kind, parsed.value);
  } catch (e) {
    console.error("saveRecord failed", e instanceof Error ? e.message : e);
    return { status: "error", turn, errors: [], failed: true, values };
  }
  revalidatePath("/", "layout"); // records feed the score card and other tabs
  return { status: "saved", turn, errors: [] };
}

export async function removeRecord(formData: FormData): Promise<void> {
  if (!(await requireOfficer())) return;
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) return;
  await getRecordStore().remove(DEMO_PLOT_ID, id);
  revalidatePath("/", "layout");
}
