import { defineConfig, devices } from "@playwright/test";

// Runs the BRIEF.md acceptance checks in a real browser against a production build.
// Set E2E_BASE_URL to test a deployed Vercel preview instead of a local build.
const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3100";
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_PATH; // optional: use an installed Chrome

export default defineConfig({
  testDir: "e2e",
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL, launchOptions: executablePath ? { executablePath } : {} },
  projects: [
    { name: "laptop", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : { command: "npm run build && npm run start -- -p 3100", url: baseURL, timeout: 180_000 },
});
