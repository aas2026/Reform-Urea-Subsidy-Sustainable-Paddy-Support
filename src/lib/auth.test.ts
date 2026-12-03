import { describe, expect, it } from "vitest";
import { checkDemoCredentials, DEMO_SESSION_VALUE, isSignedIn } from "./auth";

describe("demo sign-in", () => {
  it("accepts the demo email or staff ID with the demo password", () => {
    expect(checkDemoCredentials("officer.demo@example.com", "demo1234")).toBe(true);
    expect(checkDemoCredentials("  Officer.Demo@Example.com ", "demo1234")).toBe(true);
    expect(checkDemoCredentials("fo-0001", "demo1234")).toBe(true);
  });

  it("rejects a wrong password, an unknown user, or missing fields", () => {
    expect(checkDemoCredentials("officer.demo@example.com", "wrong")).toBe(false);
    expect(checkDemoCredentials("someone@example.com", "demo1234")).toBe(false);
    expect(checkDemoCredentials("officer.demo@example.com", "DEMO1234")).toBe(false);
    expect(checkDemoCredentials(null, "demo1234")).toBe(false);
    expect(checkDemoCredentials("officer.demo@example.com", undefined)).toBe(false);
    expect(checkDemoCredentials("x".repeat(500), "demo1234")).toBe(false);
  });

  it("treats only the demo session cookie as signed in", () => {
    expect(isSignedIn(DEMO_SESSION_VALUE)).toBe(true);
    expect(isSignedIn(undefined)).toBe(false);
    expect(isSignedIn("")).toBe(false);
    expect(isSignedIn("admin")).toBe(false);
  });
});
