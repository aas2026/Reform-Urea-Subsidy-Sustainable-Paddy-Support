"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { checkDemoCredentials, DEMO_SESSION_VALUE, SESSION_COOKIE } from "@/lib/auth";

export type SignInState = { error: boolean; identifier?: string };

export async function signIn(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const identifier = formData.get("identifier");
  if (!checkDemoCredentials(identifier, formData.get("password"))) {
    // Same message whatever was wrong, so the page never reveals which accounts exist.
    // Send back what was typed (never the password) so the officer doesn't retype it.
    return { error: true, identifier: typeof identifier === "string" ? identifier.slice(0, 200) : "" };
  }
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, DEMO_SESSION_VALUE, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 8, // one working day
  });
  redirect("/");
}

export async function signOut(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
  redirect("/sign-in");
}
