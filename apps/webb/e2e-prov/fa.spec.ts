import { expect, test } from "@playwright/test";
import { felen, skorna } from "./hjalp";

/* Öppningsdagen: en butik med ingen eller en enda sko. Körs för sig, med KARDUA_PROVANTAL satt. Se playwright.prov.config.ts. */
const antal = Number(process.env.KARDUA_PROVANTAL);
const sidor = ["", "/skor", "/skor/pumps", "/verktyg", "/fotpasset", "/skorontgen", "/jamfor", "/studion", "/fraga?q=svarta+pumps", "/hjalp-mig-valja?for=kontor&till=marin&storlek=42&max=2000", "/matcha", "/svep", "/packa", "/dagens-skor", "/skohyllan", "/provrundan", "/skovard", "/guider", "/kundservice", "/snorningen", "/varukorg", "/konto", "/om-oss"];

test("varje sida går att öppna och har en rubrik", async ({ page, request }) => {
  test.setTimeout(120_000);
  expect((await skorna(request)).length).toBe(antal);
  const fel = felen(page);
  for (const sida of sidor) {
    const svar = await page.goto(`/sv${sida}`);
    expect(svar?.status(), sida).toBe(200);
    await expect(page.locator("h1").first(), sida).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${sida} är för bred`).toBe(true);
  }
  expect(fel).toEqual([]);
});

test("en sort utan skor säger det och leder vidare", async ({ page }) => {
  await page.goto("/sv/skor/pumps");
  await expect(page.locator("main")).toContainText(antal ? "Vi har inga pumps just nu." : "Skorna är på väg in.");
  if (antal) await expect(page.getByRole("link", { name: "Se skon" })).toHaveAttribute("href", "/sv/skor");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  expect((await page.goto("/sv/skor/hattar"))?.status()).toBe(404);
});

test("startsidan lovar inte fler skor än som finns", async ({ page }) => {
  await page.goto("/sv");
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Hela skobutiken på en vägg." })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Skor vi själva hade valt." })).toHaveCount(antal ? 1 : 0);
  await expect(page.locator("main")).not.toContainText(/\b0 skor/);
});

test("verktygen som behöver fler skor säger det", async ({ page }) => {
  for (const sida of ["/jamfor", "/svep"]) {
    await page.goto(`/sv${sida}`);
    await expect(page.locator("main"), sida).toContainText("Det behövs fler skor i butiken");
    await expect(page.locator("main").getByRole("link", { name: "Se skorna" }).first(), sida).toBeVisible();
  }
});
