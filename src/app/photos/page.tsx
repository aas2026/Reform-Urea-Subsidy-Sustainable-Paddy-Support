import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isSignedIn, SESSION_COOKIE } from "@/lib/auth";
import { getPhotoStore } from "@/lib/photoStore";
import { DEMO_PLOT_ID } from "@/data/crop";
import PhotoCases from "@/components/PhotoCases";
import { getSeasonData } from "@/lib/seasonData";
import AppBar from "@/components/AppBar";

export default function PhotosPage() {
  return (
    <>
      <AppBar current="photos" />
      <Suspense fallback={<main className="page" aria-busy="true" />}>
        <PhotoData />
      </Suspense>
    </>
  );
}

async function PhotoData() {
  const cookieStore = await cookies();
  if (!isSignedIn(cookieStore.get(SESSION_COOKIE)?.value)) redirect("/sign-in");
  const store = getPhotoStore();
  let cases = null;
  try {
    cases = await store.list(DEMO_PLOT_ID);
  } catch (e) {
    console.error("photo list failed", e instanceof Error ? e.message : e);
  }
  const data = await getSeasonData();
  return <PhotoCases records={data?.records ?? null} cases={cases} persistent={store.kind === "database"} aiEnabled={Boolean(process.env.ANTHROPIC_API_KEY)} />;
}
