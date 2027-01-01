import { defineConfig } from "@playwright/test";
import grund, { dator, harMobil, mobil } from "./playwright.config";

/* Provbutiken: 240 leverantörsskor och låtsastjänster, se prov/starta.mjs. Bygg först med npm run prov -- bygg. */
const adress = `http://localhost:${process.env.KARDUA_PROVPORT ?? 3105}`;
/* Med KARDUA_PROVANTAL har butiken bara så många skor. Då körs bara testerna för en nästan tom butik. */
const fa = !!process.env.KARDUA_PROVANTAL;

export default defineConfig({
  ...grund,
  testDir: "e2e-prov",
  use: { ...grund.use, baseURL: adress },
  projects: fa ? [
    { name: "fa-dator", testMatch: /fa\.spec/, use: dator },
    { name: "fa-mobil", testMatch: /fa\.spec/, use: mobil },
  ] : [
    { name: "dator", testIgnore: /drift|fa\.spec/, use: dator },
    ...(harMobil ? [{ name: "mobil", testIgnore: /drift|fa\.spec/, use: mobil }] : []),
    /* Här stängs tjänster av och skor tar slut. Det märks för alla, så de testerna går ensamma och sist. */
    { name: "drift", testMatch: /drift/, dependencies: harMobil ? ["dator", "mobil"] : ["dator"], workers: 1, fullyParallel: false, use: dator },
  ],
  webServer: { command: "node prov/starta.mjs start", url: `${adress}/sv`, reuseExistingServer: true, timeout: 90_000 },
});
