import { defineConfig, devices } from "@playwright/test";
import { existsSync } from "node:fs";

/* I molnmiljön finns en färdig Chromium. På en egen dator används den som Playwright hämtar. */
const fardig = "/opt/pw-browsers/chromium";
const adress = process.env.KARDUA_TEST ?? "http://localhost:3101";

/* KARDUA_MOTOR=webkit kör samma tester i Safaris motor, och firefox i Firefox. Firefox har ingen telefon att härma. */
const motor = process.env.KARDUA_MOTOR;
const skarm = { viewport: { width: 1440, height: 900 } };
export const dator = { ...devices[motor === "webkit" ? "Desktop Safari" : motor === "firefox" ? "Desktop Firefox" : "Desktop Chrome"], ...skarm };
export const mobil = devices[motor === "webkit" ? "iPhone 17" : "Pixel 7"];
export const harMobil = motor !== "firefox";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  workers: 3,
  /* GitHubs maskiner är långsammare än en vanlig dator, och utan skärmkort ritar Safaris och Firefox motorer långsammare än Chromium. */
  timeout: motor ? 120_000 : process.env.CI ? 60_000 : 25_000,
  expect: { timeout: process.env.CI ? 15_000 : 5_000 },
  reporter: [["line"]],
  use: {
    baseURL: adress,
    locale: "sv-SE",
    /* Firefox på en maskin utan skärmkort vill annars inte rita i 3D. */
    ...(motor === "firefox" ? { launchOptions: { firefoxUserPrefs: { "webgl.force-enabled": true, "webgl.disabled": false } } } : {}),
    ...(!motor && existsSync(fardig) ? { launchOptions: { executablePath: fardig } } : {}),
  },
  projects: [
    { name: "dator", use: dator },
    ...(harMobil ? [{ name: "mobil", use: mobil }] : []),
  ],
  /* Utan https slänger Safari kakorna, om servern inte vet att den körs på den egna datorn. */
  webServer: process.env.KARDUA_TEST ? undefined : { command: "npx next start -p 3101", env: { KARDUA_ADRESS: adress }, url: adress, reuseExistingServer: true, timeout: 60_000 },
});
