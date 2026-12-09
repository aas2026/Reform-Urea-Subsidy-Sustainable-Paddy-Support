import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "./proxy";
import { DEMO_SESSION_VALUE, SESSION_COOKIE } from "@/lib/auth";

function request(path: string, cookie?: string) {
  const headers = new Headers();
  if (cookie !== undefined) headers.set("cookie", `${SESSION_COOKIE}=${cookie}`);
  return new NextRequest(new URL(path, "http://localhost"), { headers });
}

const location = (res: Response) => res.headers.get("location");

describe("proxy redirects", () => {
  it("sends a signed-out visitor from the score card to sign in", () => {
    expect(location(proxy(request("/")))).toBe("http://localhost/sign-in");
    expect(location(proxy(request("/", "forged")))).toBe("http://localhost/sign-in");
  });

  it("lets a signed-in officer see the score card, never cached", () => {
    const res = proxy(request("/", DEMO_SESSION_VALUE));
    expect(location(res)).toBeNull();
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("sends a signed-in officer from sign in to the score card", () => {
    expect(location(proxy(request("/sign-in", DEMO_SESSION_VALUE)))).toBe("http://localhost/");
  });

  it("shows sign in to a signed-out visitor", () => {
    expect(location(proxy(request("/sign-in")))).toBeNull();
  });

  it("protects the soil, photo and crop pages the same way", () => {
    for (const path of ["/soil", "/photos", "/crop"]) {
      expect(location(proxy(request(path)))).toBe("http://localhost/sign-in");
      expect(location(proxy(request(path, DEMO_SESSION_VALUE)))).toBeNull();
    }
  });
});
