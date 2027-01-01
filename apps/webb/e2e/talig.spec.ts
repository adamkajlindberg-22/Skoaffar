import { expect, test, type Page } from "@playwright/test";
import { avbruten } from "./motor";

/* Det kunden har sparat kan vara gammalt eller trasigt. Då ska varje verktyg ändå gå att använda. */
const trasigt = {
  personer: [{ id: "p1", par: { vanster: { langd: 264 }, hoger: { langd: 267 } }, uppdaterad: "2026-11-01" }, null, { id: "p2", namn: "Kim", par: null }],
  aktiv: "p2",
  hylla: [{ id: "h1", handle: "backe", namn: "Backe", burna: ["2026-12-01"] }, { id: "h2", handle: "trapp", namn: "Trapp", bild: "/bilder/trapp-fri.webp", form: "okänd", vader: ["hagel"], underlag: ["måne"], material: "guld", farg: "x", typ: "x" }, null, 7, { id: "h3", namn: "Sommarskorna", eu: "42", vader: "regn", burna: null, svar: "bra", tillagd: "i går" }],
  svep: [null, { handle: "torg", ja: true }],
  stad: 5,
};
const med = (page: Page, kund: unknown) => page.addInitScript((k) => { if (!localStorage.getItem("kardua.kund.v1")) localStorage.setItem("kardua.kund.v1", k); }, JSON.stringify(kund));
const hopp = (page: Page) => page.addInitScript(() => {
  const w = window as unknown as { hopp: number };
  w.hopp = 0;
  new PerformanceObserver((l) => { for (const e of l.getEntries() as (PerformanceEntry & { hadRecentInput: boolean; value: number })[]) if (!e.hadRecentInput) w.hopp += e.value; }).observe({ type: "layout-shift", buffered: true });
});

test("verktygen tål gamla och trasiga sparade uppgifter", async ({ page }) => {
  test.setTimeout(process.env.KARDUA_MOTOR ? 240_000 : 90_000);
  const fel: string[] = [];
  page.on("pageerror", (e) => { if (!avbruten(e.message)) fel.push(e.message); });
  await med(page, trasigt);
  for (const v of ["skohyllan", "packa", "dagens-skor", "provrundan", "snorningen", "skovard", "fotpasset", "matcha", "jamfor", "fraga", "konto", "hjalp-mig-valja", "skor", "skor/kangor/backe", ""]) {
    await page.goto(`/sv/${v}`);
    await expect(page.locator("h1").first(), v).toBeVisible();
    await expect(page.getByText("Nu blev det trassel"), v).toHaveCount(0);
  }
  expect(fel).toEqual([]);
});

test("det som går att läsa finns kvar när resten är trasigt", async ({ page }) => {
  await med(page, trasigt);
  await page.goto("/sv/skohyllan");
  await expect(page.getByText(/3 par på hyllan/)).toBeVisible();
  await page.goto("/sv/skor/kangor/backe");
  await expect(page.getByRole("radio", { name: "43", exact: true })).toBeChecked();
});

for (const v of ["varukorg", "hjalp-mig-valja?for=kontor&till=marin&storlek=42&max=2000", "fraga"]) {
  test(`inget hoppar medan ${v.split("?")[0]} laddar, och sidfoten börjar under första skärmen`, async ({ page }) => {
    await hopp(page);
    await page.goto(`/sv/${v}`);
    await page.waitForLoadState("networkidle");
    expect(await page.evaluate(() => (window as unknown as { hopp: number }).hopp)).toBeLessThan(0.02);
    expect(await page.getByRole("contentinfo").evaluate((e) => e.getBoundingClientRect().top + scrollY - innerHeight)).toBeGreaterThanOrEqual(0);
  });
}

test("Jämför håller sig på skärmen med den största storleken", async ({ page }) => {
  await page.goto("/sv/jamfor?a=torg&b=stig");
  for (const [falt, vilken] of [["#stl-a", 0], ["#stl-b", -1], ["#stl-a", -1]] as const) {
    const val = page.locator(falt);
    await val.selectOption((await val.locator("option").allTextContents()).at(vilken)!);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
});

test("Hjälp mig välja säger varför storleken är en annan", async ({ page }) => {
  await page.goto("/sv/hjalp-mig-valja?for=skog&storlek=42&max=2000");
  await expect(page.getByText("43 borde sitta. Räknat på att du brukar ha 42. Skon är kort inuti för sin storlek, därför en större.").first()).toBeVisible();
  await page.goto("/en/hjalp-mig-valja?for=kontor&till=marin&storlek=42&max=2000");
  await expect(page.getByText(/This kind should sit closer to the foot than a sneaker, so go down a size\./).first()).toBeVisible();
});

test("Fråga visar inte samma sko i tre färger när en annan passar lika bra", async ({ page, isMobile }) => {
  await page.goto("/sv/fraga");
  await page.getByRole("textbox").fill("Något bekvämt till kontoret under 1500 kronor");
  await page.getByRole("button", { name: "Fråga", exact: true }).click();
  const skor = page.locator("article ol > li");
  await expect(skor).toHaveCount(3);
  await expect(page.locator("article").getByRole("link", { name: /Torg/ }).first()).toBeVisible();
  const [a, b, c] = await skor.evaluateAll((l) => l.map((e) => e.getBoundingClientRect()).map(({ top, width }) => ({ top, width })));
  expect(Math.abs(b!.top - c!.top)).toBeLessThan(2);
  if (isMobile) expect(a!.width).toBeGreaterThan(b!.width * 1.8);
});
