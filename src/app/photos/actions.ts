"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { isSignedIn, SESSION_COOKIE } from "@/lib/auth";
import { daysAfterSowing, parseCaseInput, parseReview, type CaseField, type ReviewField } from "@/lib/photo";
import { readPhotos } from "@/lib/photoAi";
import { getPhotoStore } from "@/lib/photoStore";
import { getCropStore } from "@/lib/cropStore";
import { sortSeasons } from "@/lib/crop";
import { DEMO_PLOT_ID } from "@/data/crop";
import { MAX_PHOTOS } from "@/data/photo";

export type NewCaseState = { status: "idle" | "saved" | "error"; errors: CaseField[]; failed?: boolean };
export type ReviewState = { status: "idle" | "saved" | "error"; errors: ReviewField[] };

async function requireOfficer(): Promise<boolean> {
  const cookieStore = await cookies();
  return isSignedIn(cookieStore.get(SESSION_COOKIE)?.value);
}

/** Today in Malaysia, YYYY-MM-DD. */
const todayMY = () => new Date(Date.now() + 8 * 3_600_000).toISOString().slice(0, 10);

export async function createCase(_prev: NewCaseState, formData: FormData): Promise<NewCaseState> {
  if (!(await requireOfficer())) return { status: "error", errors: [], failed: true };
  const files = formData.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0).slice(0, MAX_PHOTOS + 1);
  const parsed = parseCaseInput({
    growthStage: formData.get("growthStage"),
    note: formData.get("note"),
    photos: files.map((f) => ({ mime: f.type, size: f.size })),
  });
  if (!parsed.ok) return { status: "error", errors: parsed.errors };

  try {
    const photos = await Promise.all(
      files.map(async (f) => ({ mime: f.type, data: Buffer.from(await f.arrayBuffer()).toString("base64") })),
    );
    // Days after sowing from the latest crop record, if there is one.
    const seasons = sortSeasons(await getCropStore().list(DEMO_PLOT_ID));
    const latest = seasons.length > 0 ? seasons[seasons.length - 1] : null;
    const das = daysAfterSowing(latest?.sowingDate ?? null, todayMY());
    const daysForCase = das !== null && das <= 200 ? das : null;
    const ai = await readPhotos({ photos, growthStage: parsed.growthStage, daysAfterSowing: daysForCase, note: parsed.note });
    await getPhotoStore().add(DEMO_PLOT_ID, {
      growthStage: parsed.growthStage,
      daysAfterSowing: daysForCase,
      note: parsed.note,
      photos,
      aiStatus: ai.status,
      reading: ai.reading,
    });
  } catch (e) {
    console.error("createCase failed", e instanceof Error ? e.message : e);
    return { status: "error", errors: [], failed: true };
  }
  revalidatePath("/photos");
  revalidatePath("/"); // the score card counts photo cases
  return { status: "saved", errors: [] };
}

export async function reviewCase(_prev: ReviewState, formData: FormData): Promise<ReviewState> {
  if (!(await requireOfficer())) return { status: "error", errors: [] };
  const id = Number(formData.get("id"));
  const parsed = parseReview({ officerDiagnosis: formData.get("officerDiagnosis"), ipmAdvice: formData.get("ipmAdvice") });
  if (!Number.isInteger(id) || id <= 0) return { status: "error", errors: [] };
  if (!parsed.ok) return { status: "error", errors: parsed.errors };
  await getPhotoStore().review(DEMO_PLOT_ID, id, parsed.officerDiagnosis, parsed.ipmAdvice);
  revalidatePath("/photos");
  return { status: "saved", errors: [] };
}

export async function removeCase(formData: FormData): Promise<void> {
  if (!(await requireOfficer())) return;
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) return;
  await getPhotoStore().remove(DEMO_PLOT_ID, id);
  revalidatePath("/photos");
  revalidatePath("/"); // the score card counts photo cases
}
