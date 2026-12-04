import { describe, expect, it } from "vitest";
import { databaseUrl } from "./db";

describe("databaseUrl", () => {
  it("returns DATABASE_URL when it is set", () => {
    const url = "postgresql://user:password@example.neon.tech/neondb?sslmode=require";
    expect(databaseUrl({ DATABASE_URL: url })).toBe(url);
  });

  it("throws a clear error when DATABASE_URL is missing", () => {
    expect(() => databaseUrl({})).toThrow(/DATABASE_URL is not set/);
  });
});
