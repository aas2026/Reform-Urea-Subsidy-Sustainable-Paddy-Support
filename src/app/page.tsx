import { Suspense } from "react";
import { officerPage } from "@/lib/officerPage";
import { getPhotoStore } from "@/lib/photoStore";
import { scoreRecords } from "@/lib/recordScore";
import { getSeasonData } from "@/lib/seasonData";
import { DEMO_PLOT_ID } from "@/data/crop";
import AppBar from "@/components/AppBar";
import ScoreCard from "@/components/ScoreCard";

export default function Home() {
  return (
    <>
      <AppBar />
      <Suspense fallback={<main className="page" aria-busy="true" />}>
        <ScoreData />
      </Suspense>
    </>
  );
}

/** Reads the saved records on every visit, so the score always matches the other tabs. */
async function ScoreData() {
  await officerPage();
  const [data, photos] = await Promise.all([
    getSeasonData(),
    getPhotoStore().latestDate(DEMO_PLOT_ID).catch((e: unknown) => {
      console.error("photo date failed", e instanceof Error ? e.message : e);
      return undefined;
    }),
  ]);
  const loaded = data !== null && photos !== undefined;
  return <ScoreCard records={loaded ? scoreRecords(data, photos) : null} data={loaded ? data : null} />;
}
