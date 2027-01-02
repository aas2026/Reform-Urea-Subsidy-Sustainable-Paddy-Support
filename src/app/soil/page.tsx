import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isSignedIn, SESSION_COOKIE } from "@/lib/auth";
import { getSoilStore } from "@/lib/soilStore";
import { DEMO_PLOT_ID } from "@/data/crop";
import SoilTestView from "@/components/SoilTestView";
import { getSeasonData } from "@/lib/seasonData";
import AppBar from "@/components/AppBar";

export default function SoilPage() {
  return (
    <>
      <AppBar current="soil" />
      <Suspense fallback={<main className="page" aria-busy="true" />}>
        <SoilData />
      </Suspense>
    </>
  );
}

async function SoilData() {
  const cookieStore = await cookies();
  if (!isSignedIn(cookieStore.get(SESSION_COOKIE)?.value)) redirect("/sign-in");
  const store = getSoilStore();
  let tests = null;
  try {
    tests = await store.list(DEMO_PLOT_ID);
  } catch (e) {
    console.error("soil list failed", e instanceof Error ? e.message : e);
  }
  const data = await getSeasonData();
  return <SoilTestView records={data?.records ?? null} tests={tests} persistent={store.kind === "database"} />;
}
