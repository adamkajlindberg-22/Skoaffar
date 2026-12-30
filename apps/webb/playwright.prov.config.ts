import { defineConfig, devices } from "@playwright/test";
import grund from "./playwright.config";

/* Provbutiken: 240 leverantörsskor och låtsastjänster, se prov/starta.mjs. Bygg först med npm run prov -- bygg. */
const adress = `http://localhost:${process.env.KARDUA_PROVPORT ?? 3105}`;
/* Med KARDUA_PROVANTAL har butiken bara så många skor. Då körs bara testerna för en nästan tom butik. */
const fa = !!process.env.KARDUA_PROVANTAL;

export default defineConfig({
  ...grund,
  testDir: "e2e-prov",
  use: { ...grund.use, baseURL: adress },
  projects: fa ? [
    { name: "fa-dator", testMatch: /fa\.spec/, use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "fa-mobil", testMatch: /fa\.spec/, use: { ...devices["Pixel 7"] } },
  ] : [
    { name: "dator", testIgnore: /drift|fa\.spec/, use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "mobil", testIgnore: /drift|fa\.spec/, use: { ...devices["Pixel 7"] } },
    /* Här stängs tjänster av och skor tar slut. Det märks för alla, så de testerna går ensamma och sist. */
    { name: "drift", testMatch: /drift/, dependencies: ["dator", "mobil"], workers: 1, fullyParallel: false, use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
  ],
  webServer: { command: "node prov/starta.mjs start", url: `${adress}/sv`, reuseExistingServer: true, timeout: 90_000 },
});
