import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isSignedIn, SESSION_COOKIE } from "@/lib/auth";
import { getCropStore } from "@/lib/cropStore";
import { DEMO_PLOT_ID } from "@/data/crop";
import CropRecord from "@/components/CropRecord";
import { getSeasonData } from "@/lib/seasonData";
import AppBar from "@/components/AppBar";

export default function CropPage() {
  return (
    <>
      <AppBar current="crop" />
      <Suspense fallback={<main className="page" aria-busy="true" />}>
        <CropData />
      </Suspense>
    </>
  );
}

async function CropData() {
  const cookieStore = await cookies();
  if (!isSignedIn(cookieStore.get(SESSION_COOKIE)?.value)) redirect("/sign-in");
  const store = getCropStore();
  let seasons = null;
  try {
    seasons = await store.list(DEMO_PLOT_ID);
  } catch (e) {
    console.error("crop list failed", e instanceof Error ? e.message : e);
  }
  const data = await getSeasonData();
  return <CropRecord records={data?.records ?? null} seasons={seasons} persistent={store.kind === "database"} />;
}
