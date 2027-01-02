import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isSignedIn, SESSION_COOKIE } from "@/lib/auth";
import { getCropStore } from "@/lib/cropStore";
import { getPhotoStore } from "@/lib/photoStore";
import { getSoilStore } from "@/lib/soilStore";
import { currentSeasonYield, type ScoreRecords } from "@/lib/recordScore";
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

/** Reads the saved records on every visit, so the score always matches the three tabs. */
async function ScoreData() {
  const cookieStore = await cookies();
  if (!isSignedIn(cookieStore.get(SESSION_COOKIE)?.value)) redirect("/sign-in");
  let records: ScoreRecords | null = null;
  try {
    const [tests, seasons, photos] = await Promise.all([
      getSoilStore().list(DEMO_PLOT_ID),
      getCropStore().list(DEMO_PLOT_ID),
      getPhotoStore().latestDate(DEMO_PLOT_ID),
    ]);
    records = { soil: tests[0]?.sampleDate ?? null, yield: currentSeasonYield(seasons), photos };
  } catch (e) {
    console.error("score records failed", e instanceof Error ? e.message : e);
  }
  return <ScoreCard records={records} />;
}
