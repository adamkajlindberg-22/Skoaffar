import { defineConfig, devices } from "@playwright/test";
import { existsSync } from "node:fs";

/* I molnmiljön finns en färdig Chromium. På en egen dator används den som Playwright hämtar. */
const fardig = "/opt/pw-browsers/chromium";
const adress = process.env.KARDUA_TEST ?? "http://localhost:3101";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  workers: 3,
  /* GitHubs maskiner är långsammare än en vanlig dator. */
  timeout: process.env.CI ? 60_000 : 25_000,
  expect: { timeout: process.env.CI ? 15_000 : 5_000 },
  reporter: [["line"]],
  use: { baseURL: adress, locale: "sv-SE", ...(existsSync(fardig) ? { launchOptions: { executablePath: fardig } } : {}) },
  projects: [
    { name: "dator", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "mobil", use: { ...devices["Pixel 7"] } },
  ],
  webServer: process.env.KARDUA_TEST ? undefined : { command: "npx next start -p 3101", url: adress, reuseExistingServer: true, timeout: 60_000 },
});
