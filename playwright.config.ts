import { defineConfig, devices } from "@playwright/test";

// Runs the BRIEF.md acceptance checks in a real browser against a production build.
// Set E2E_BASE_URL to test a deployed Vercel preview instead of a local build.
const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3100";
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_PATH; // optional: use an installed Chrome

const SAVES_RECORDS = /(soil|crop|photos|records|season)\.spec\.ts$/;

export default defineConfig({
  testDir: "e2e",
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL, launchOptions: executablePath ? { executablePath } : {} },
  projects: [
    { name: "laptop", use: { ...devices["Desktop Chrome"] }, testIgnore: SAVES_RECORDS },
    { name: "phone", use: { ...devices["Pixel 7"] } },
    // Saved records change the shared demo plot's score, so these run last, one at a time.
    { name: "records", use: { ...devices["Desktop Chrome"] }, testMatch: SAVES_RECORDS, workers: 1, dependencies: ["laptop", "phone"] },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : { command: "npm run build && npm run start -- -p 3100", url: baseURL, timeout: 180_000 },
});
