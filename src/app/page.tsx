import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isSignedIn, SESSION_COOKIE } from "@/lib/auth";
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
  const cookieStore = await cookies();
  if (!isSignedIn(cookieStore.get(SESSION_COOKIE)?.value)) redirect("/sign-in");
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
