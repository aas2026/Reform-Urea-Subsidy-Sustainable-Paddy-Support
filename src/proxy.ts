import { NextResponse, type NextRequest } from "next/server";
import { isSignedIn, SESSION_COOKIE } from "@/lib/auth";

// Signed out: the score card sends you to sign in. Signed in: sign-in sends you to the score card.
export function proxy(request: NextRequest) {
  const signedIn = isSignedIn(request.cookies.get(SESSION_COOKIE)?.value);
  const { pathname } = request.nextUrl;

  if (pathname === "/" && !signedIn) {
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
  matcher: ["/", "/sign-in"],
};
