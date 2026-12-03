/**
 * Demo sign-in for capstone reviewers.
 *
 * There is one fictional officer account and no database. The account details
 * are printed on the sign-in page on purpose, so this is a demo gate, not a
 * security control. Real accounts (stored, hashed passwords, roles) are out of
 * scope; see docs/ARCHITECTURE.md.
 */

export const SESSION_COOKIE = "mpf_session";

export const DEMO_OFFICER = {
  email: "officer.demo@example.com",
  staffId: "FO-0001",
  password: "demo1234",
  name: "Officer Demo",
} as const;

/** What the signed-in pages show about the officer (no password). */
export const DEMO_OFFICER_PROFILE = { name: DEMO_OFFICER.name, staffId: DEMO_OFFICER.staffId } as const;

/** The cookie value that marks the demo officer as signed in. */
export const DEMO_SESSION_VALUE = DEMO_OFFICER.staffId;

/** True when the email (or staff ID) and password match the demo officer. */
export function checkDemoCredentials(identifier: unknown, password: unknown): boolean {
  if (typeof identifier !== "string" || typeof password !== "string") return false;
  if (identifier.length > 200 || password.length > 200) return false;
  const id = identifier.trim().toLowerCase();
  const idMatches = id === DEMO_OFFICER.email || id === DEMO_OFFICER.staffId.toLowerCase();
  return idMatches && password === DEMO_OFFICER.password;
}

export function isSignedIn(cookieValue: string | undefined): boolean {
  return cookieValue === DEMO_SESSION_VALUE;
}
