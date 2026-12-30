import { expect, test, type Page } from "@playwright/test";

const dag = (n: number) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
const sko = (o: object = {}) => ({ id: "a", handle: "omvag", namn: "Omväg", bild: "/bilder/omvag-fri.webp", form: "lag", eu: 42, inre: 281, pris: 1495, material: "lader", vader: ["torrt"], underlag: ["gata"], burna: [], forut: 0, vardad: null, paVag: false, kom: dag(3), tillagd: dag(3), svar: null, ...o });
const maja = { id: "p", namn: "Maja", par: { vanster: { langd: 264, fel: 2 }, hoger: { langd: 267, fel: 2 }, metod: "linjal" }, uppdaterad: new Date().toISOString() };
const med = (page: Page, kund: object) => page.addInitScript((k) => { if (!localStorage.getItem("kardua.kund.v1")) localStorage.setItem("kardua.kund.v1", k); }, JSON.stringify({ personer: [], aktiv: null, hylla: [], svep: [], stad: null, ...kund }));
const order = (nummer: string, dagar: number, status: string) => ({ id: nummer, nummer, datum: new Date(Date.now() - dagar * 864e5).toISOString(), status, lank: `https://exempel.invalid/${nummer}`, summa: { belopp: 1495, valuta: "SEK" }, rader: [{ namn: "Omväg", detalj: "42", antal: 1, bild: "/bilder/omvag.webp" }] });

test("den inloggade möts av sitt namn och ser rätt val för varje order", async ({ page }) => {
  await page.route("**/api/konto", (r) => r.fulfill({ json: { oppet: true, inloggad: true, namn: "Maja", epost: "maja@exempel.invalid", ordrar: [order("#3", 1, "UNFULFILLED"), order("#2", 9, "FULFILLED"), order("#1", 90, "FULFILLED")] } }));
  await page.route("**/api/konto/data**", (r) => r.fulfill({ json: { data: null } }));
  await page.goto("/sv/konto");
  await expect(page.getByText("Hej Maja.")).toBeVisible();
  await expect(page.getByText("Du loggar in med mejl")).toHaveCount(0);
  const rad = (n: string) => page.getByRole("listitem").filter({ hasText: `${n},` });
  await expect(rad("#3").getByRole("link", { name: "Visa ordern" })).toBeVisible();
  await expect(rad("#3").getByRole("link", { name: "Ångra köpet" })).toBeVisible();
  await expect(rad("#2").getByRole("link", { name: "Följ paketet" })).toBeVisible();
  /* Efter två månader går köpet inte att ångra. Då leder raden till reklamationen i stället. */
  await expect(rad("#1").getByRole("link", { name: "Ångra köpet" })).toHaveCount(0);
  await expect(rad("#1").getByRole("link", { name: "Något fel på skorna?" })).toBeVisible();
  await expect(rad("#1").locator("img")).toHaveCount(1);
});

test("två dagar efter att skorna kom står det hur man går in dem", async ({ page }) => {
  await med(page, { hylla: [sko()] });
  await page.goto("/sv/skohyllan");
  await expect(page.getByText("Gå in dem")).toBeVisible();
  await expect(page.getByText(/Skaver de ändå, lämna tillbaka dem medan du har öppet köp/)).toBeVisible();
});

test("skor som kom i går får inga råd om att gås in än", async ({ page }) => {
  await med(page, { hylla: [sko({ kom: dag(1), tillagd: dag(1) })] });
  await page.goto("/sv/skohyllan");
  await expect(page.getByText(/^Öppet köp till och med/)).toBeVisible();
  await expect(page.getByText("Gå in dem")).toHaveCount(0);
});

test("ett fotpass som togs bort av misstag går att få tillbaka", async ({ page }) => {
  await med(page, { personer: [maja], aktiv: "p" });
  await page.goto("/sv/fotpasset");
  await page.getByRole("button", { name: "Ta bort Maja" }).click();
  await expect(page.getByText("Fotpasset för Maja togs bort.")).toBeInViewport();
  await page.getByRole("button", { name: "Ångra", exact: true }).click();
  await expect(page.getByRole("heading", { name: /Maja/ }).first()).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("kardua.kund.v1")!).personer.length)).toBe(1);
});

test("sidan säger till när webbläsaren inte kan spara", async ({ page }) => {
  await med(page, { hylla: [sko()] });
  await page.goto("/sv/skohyllan");
  await expect(page.getByText(/Webbläsaren kunde inte spara/)).toHaveCount(0);
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException("fullt", "QuotaExceededError"); }; });
  await page.getByRole("button", { name: "Jag hade dem i dag" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Webbläsaren kunde inte spara" })).toBeVisible();
});

test("tacksidan påstår inget köp när det inte finns något", async ({ page }) => {
  await page.goto("/sv/tack");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Inget köp här.");
});

test("en delad länk har alltid en bild som appar kan visa", async ({ request }) => {
  for (const v of ["/sv", "/sv/skor", "/sv/skor/stovlar", "/sv/skor/pumps/premiar", "/sv/jamfor", "/sv/studion", "/en/shoes"]) {
    const html = await (await request.get(v)).text();
    const bild = html.match(/property="og:image" content="([^"]+)"/)?.[1];
    expect(bild, v).toMatch(/\.jpg$/);
    const svar = await request.get(new URL(bild!).pathname);
    expect(svar.status(), v).toBe(200);
    expect(svar.headers()["content-type"], v).toBe("image/jpeg");
    expect(html, v).toContain('property="og:site_name" content="Kardua"');
  }
});

test("önskelistan tar med skorna och rätt storlek till den som ska köpa", async ({ page, context, browser, isMobile }) => {
  await med(page, { personer: [maja], aktiv: "p", svep: [{ handle: "omvag", ja: true }, { handle: "torg", ja: true }, { handle: "vals", ja: false }] });
  await page.addInitScript(() => { Object.defineProperty(navigator, "share", { value: (d: { url: string }) => { (window as unknown as { delat: string }).delat = d.url; return Promise.resolve(); } }); });
  if (!isMobile) await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/sv/skor?gillade=1&sitter=0");
  await page.getByRole("button", { name: "Skicka önskelistan" }).click();
  if (!isMobile) await expect(page.getByText("Länken är kopierad")).toBeVisible();
  const lank = await page.evaluate((m) => (m ? (window as unknown as { delat: string }).delat : navigator.clipboard.readText()), isMobile);
  /* Måtten får bara ligga efter #, som aldrig skickas till servern. */
  expect(lank.split("#")[0]).not.toMatch(/264|Maja/);

  const annan = await browser.newContext();
  const mottagare = await annan.newPage();
  await mottagare.goto(lank);
  await expect(mottagare.getByRole("heading", { level: 1 })).toHaveText("Maja önskar sig de här.");
  await expect(mottagare.getByText(/fötter på 264 och 267 mm/)).toBeVisible();
  const kort = mottagare.locator("article");
  await expect(kort).toHaveCount(2);
  await expect(kort.filter({ hasText: "Omväg" })).toContainText(/\d+ sitter/);
  const eu = (await kort.filter({ hasText: "Omväg" }).innerText()).match(/(\d+(?:,\d)?) sitter/)![1]!;
  await kort.filter({ hasText: "Omväg" }).getByRole("link").click();
  await expect(mottagare).toHaveURL(/omvag\?storlek=/);
  await expect(mottagare.getByRole("radio", { name: eu, exact: true })).toBeChecked();
  await annan.close();
});

test("en önskelista utan mått ber mottagaren fråga efter storleken", async ({ page }) => {
  await page.goto("/sv/skor?urval=omvag,torg&sitter=0#lista?onskar=1");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("En önskelista till dig.");
  await expect(page.getByText("Fråga efter storleken innan du köper.")).toBeVisible();
  await page.getByRole("button", { name: "Utvalda, 2" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Skor");
});
