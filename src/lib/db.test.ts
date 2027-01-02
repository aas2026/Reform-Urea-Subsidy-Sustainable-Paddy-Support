import { describe, expect, it } from "vitest";
import { once, databaseUrl } from "./db";

describe("databaseUrl", () => {
  it("returns DATABASE_URL when it is set", () => {
    const url = "postgresql://user:password@example.neon.tech/neondb?sslmode=require";
    expect(databaseUrl({ DATABASE_URL: url })).toBe(url);
  });

  it("throws a clear error when DATABASE_URL is missing", () => {
    expect(() => databaseUrl({})).toThrow(/DATABASE_URL is not set/);
  });
});

describe("once", () => {
  it("shares one try, and tries again after a failure", async () => {
    let calls = 0;
    const ensure = once(async () => {
      if (++calls === 1) throw new Error("dropped");
    });
    const both = [ensure(), ensure()];
    expect((await Promise.allSettled(both)).map((r) => r.status)).toEqual(["rejected", "rejected"]);
    await ensure();
    await ensure();
    expect(calls).toBe(2);
  });
});
