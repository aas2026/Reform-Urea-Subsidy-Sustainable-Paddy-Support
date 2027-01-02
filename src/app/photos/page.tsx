import { Suspense } from "react";
import { officerPage } from "@/lib/officerPage";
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
  await officerPage();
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
