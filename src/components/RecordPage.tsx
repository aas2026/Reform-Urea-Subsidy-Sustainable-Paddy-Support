import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Tab } from "@/data/records";
import { isSignedIn, SESSION_COOKIE } from "@/lib/auth";
import { getRecordStore } from "@/lib/recordStore";
import { getSeasonData } from "@/lib/seasonData";
import AppBar from "./AppBar";
import RecordTab from "./RecordTab";

type RecordOnlyTab = Exclude<Tab, "soil" | "photos" | "crop">;

/** The server half of the Field, Fertiliser, Water, Straw & carbon and Income tabs. */
export default function RecordPage({ tab }: { tab: RecordOnlyTab }) {
  return (
    <>
      <AppBar current={tab} />
      <Suspense fallback={<main className="page" aria-busy="true" />}>
        <RecordData tab={tab} />
      </Suspense>
    </>
  );
}

async function RecordData({ tab }: { tab: RecordOnlyTab }) {
  const cookieStore = await cookies();
  if (!isSignedIn(cookieStore.get(SESSION_COOKIE)?.value)) redirect("/sign-in");
  return <RecordTab tab={tab} data={await getSeasonData()} persistent={getRecordStore().kind === "database"} />;
}
