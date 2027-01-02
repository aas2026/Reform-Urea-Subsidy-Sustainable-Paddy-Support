/** The gate every page that reads saved records passes first. Server code only. */
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { isSignedIn, SESSION_COOKIE } from "@/lib/auth";

/**
 * Waits for a real visit, then checks the demo sign-in.
 *
 * Without connection(), Next.js also runs the page to prefetch each tab link and
 * cancels its database calls part-way, which made records fail to load at random.
 */
export async function officerPage(): Promise<void> {
  await connection();
  const cookieStore = await cookies();
  if (!isSignedIn(cookieStore.get(SESSION_COOKIE)?.value)) redirect("/sign-in");
}
