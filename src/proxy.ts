import { NextResponse, type NextRequest } from "next/server";
import { isSignedIn, SESSION_COOKIE } from "@/lib/auth";

/** Pages that need the demo officer to be signed in. */
export const PROTECTED_PATHS = ["/", "/field", "/soil", "/fertiliser", "/water", "/photos", "/crop", "/straw", "/income"];

// Signed out: the app's pages send you to sign in. Signed in: sign-in sends you to the score card.
export function proxy(request: NextRequest) {
  const signedIn = isSignedIn(request.cookies.get(SESSION_COOKIE)?.value);
  const { pathname } = request.nextUrl;

  if (PROTECTED_PATHS.includes(pathname) && !signedIn) {
    return NextResponse.redirect(new URL("/sign-in", request.url));
  }
  if (pathname === "/sign-in" && signedIn) {
    return NextResponse.redirect(new URL("/", request.url));
  }
  const response = NextResponse.next();
  // Don't let the browser show a signed-in page from its cache after sign-out.
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export const config = {
  matcher: ["/", "/field", "/soil", "/fertiliser", "/water", "/photos", "/crop", "/straw", "/income", "/sign-in"],
};
