import { cookies } from "next/headers";
import { isSignedIn, SESSION_COOKIE } from "@/lib/auth";
import { getCropStore } from "@/lib/cropStore";
import { getSoilStore } from "@/lib/soilStore";
import { DEMO_PLOT_ID } from "@/data/crop";

/** Downloads the report attached to a soil test or crop season. Signed-in officer only. */
export async function GET(_req: Request, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const cookieStore = await cookies();
  if (!isSignedIn(cookieStore.get(SESSION_COOKIE)?.value)) return new Response("Sign in first", { status: 401 });
  const { kind, id: rawId } = await params;
  const id = Number(rawId);
  const store = kind === "soil" ? getSoilStore() : kind === "crop" ? getCropStore() : null;
  if (!store || !Number.isInteger(id) || id <= 0 || id > 2_147_483_647) return new Response("Not found", { status: 404 });
  const file = await store.report(DEMO_PLOT_ID, id);
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(file.data, "base64"), {
    headers: {
      "Content-Type": file.mime,
      // Always a download, never opened as a page on this site.
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(file.name)}`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
