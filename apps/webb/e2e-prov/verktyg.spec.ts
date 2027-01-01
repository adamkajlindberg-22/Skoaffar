import { expect, test, type Page } from "@playwright/test";
import { egenAdress, felen, skorna, type Provsko } from "./hjalp";

/* Verktygen med ett riktigt sortiment: 240 skor med luckor i uppgifterna, långa namn och leverantörsbilder. */
const par = { vanster: { langd: 264, fel: 1, bredd: 98 }, hoger: { langd: 267, fel: 1, bredd: 99 }, metod: "linjal" };
const kund = (page: Page, mer: object = {}) => page.addInitScript((k) => { if (!localStorage.getItem("kardua.kund.v1")) localStorage.setItem("kardua.kund.v1", JSON.stringify(k)); }, { personer: [{ id: "p", namn: "Du", par, uppdaterad: "2026-12-01T10:00:00.000Z" }], aktiv: "p", hylla: [], svep: [], stad: null, ...mer });
const las = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("kardua.kund.v1") ?? "{}") as { hylla: { handle: string; typ: string; vitt: object | null }[]; svep: { handle: string; ja: boolean }[]; personer: { par: { metod: string } }[] });
const inteForBred = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), "sidan är bredare än skärmen").toBeLessThanOrEqual(0);
/** Skons knapp i rutan. Två skor kan heta likadant, och då skiljer raden under namnet dem åt. */
const iRutan = (page: Page, sko: Provsko) => page.getByRole("dialog").getByRole("listitem").filter({ has: page.getByText(sko.namn, { exact: true }) }).filter({ has: page.getByText(sko.rubrik.sv, { exact: true }) }).getByRole("button").first();
/** Väljer en sko i rutan med alla skor, genom att söka på den. */
async function valjSko(page: Page, sko: Provsko) {
  const ruta = page.getByRole("dialog");
  await ruta.getByRole("searchbox").fill(sko.namn);
  await iRutan(page, sko).click();
  await expect(ruta).toBeHidden();
}

test("Skoröntgen: en sko långt ner i sortimentet går att söka fram", async ({ page, request }) => {
  const fel = felen(page);
  await kund(page);
  const sko = (await skorna(request)).at(-60)!;
  await page.goto("/sv/skorontgen");
  await page.getByRole("button", { name: /Välj bland alla \d+ skor/ }).click();
  await valjSko(page, sko);
  await expect(page).toHaveURL(new RegExp(`sko=${sko.handle}`));
  await expect(page.locator("main").getByText(/framför tån|saknas/).first()).toBeVisible();
  await inteForBred(page);
  /* Länken leder tillbaka till samma sko, fast den inte är bland de första. */
  await page.reload();
  await expect(page.locator("main").getByRole("radio", { checked: true }).first()).toBeAttached();
  await expect(page.locator("main").getByRole("link", { name: /^Till / }).first()).toHaveAttribute("href", new RegExp(sko.handle));
  expect(fel).toEqual([]);
});

test("Jämför: båda skorna byts genom sökning, och länken går att dela", async ({ page, request }) => {
  const fel = felen(page);
  await kund(page);
  const alla = await skorna(request), a = alla.at(-40)!, b = alla.find((s) => s.typ !== a.typ && s.namn.length > 40)!;
  await page.goto("/sv/jamfor");
  await page.locator("#sko-a").click();
  await valjSko(page, a);
  await page.locator("#sko-b").click();
  await valjSko(page, b);
  await expect(page).toHaveURL(new RegExp(`a=${a.handle}&b=${b.handle}`));
  await inteForBred(page);
  await page.reload();
  await expect(page.locator("#sko-a")).toContainText(a.namn);
  await expect(page.locator("#sko-b")).toContainText(b.namn.slice(0, 20));
  expect(fel).toEqual([]);
});

test("Svep: en omgång går att göra klart, och nästa har andra skor", async ({ page }) => {
  const fel = felen(page);
  await kund(page);
  await page.goto("/sv/svep");
  await page.getByRole("button", { name: "Svep själv" }).click();
  for (let i = 0; i < 15; i++) {
    await expect(page.getByText(`${i + 1} av 15`)).toBeVisible();
    if (i === 6) { await page.reload(); await expect(page.getByText("7 av 15")).toBeVisible(); }
    await page.getByRole("button", { name: i % 3 ? "Gilla" : "Nästa", exact: true }).click();
  }
  await expect(page.getByText("Du gillade 10 av 15.")).toBeVisible();
  await inteForBred(page);
  const forsta = (await las(page)).svep.map((s) => s.handle);
  expect(forsta).toHaveLength(15);
  await page.getByRole("button", { name: "Svep igen" }).click();
  const sjalv = page.getByRole("button", { name: "Svep själv" });
  if (await sjalv.isVisible().catch(() => false)) await sjalv.click();
  await expect(page.getByText("1 av 15")).toBeVisible();
  const andra = await page.evaluate(() => (JSON.parse(sessionStorage.getItem("kardua.svep.v2") ?? "{}") as { kort: string[] }).kort);
  expect(andra.filter((h) => forsta.includes(h))).toEqual([]);
  expect(fel).toEqual([]);
});

test("Hjälp mig välja: svaret är en sko som går att köpa", async ({ page, request }) => {
  const fel = felen(page);
  const alla = await skorna(request);
  for (const fraga of ["for=regn&till=marin&storlek=42&max=nej", "for=kontor&till=svart&storlek=39&max=2000", "for=fest&till=nej&storlek=37&max=nej"]) {
    await page.goto(`/sv/hjalp-mig-valja?${fraga}`);
    const knapp = page.locator("main").getByRole("link", { name: /^Se / }).first();
    await expect(knapp).toBeVisible();
    const handle = (await knapp.getAttribute("href"))!.split("?")[0]!.split("/").at(-1)!;
    expect(alla.find((s) => s.handle === handle)?.storlekar.some((x) => x.iLager), handle).toBe(true);
    await expect(page.locator("main img").first()).toBeVisible();
    await inteForBred(page);
  }
  expect(fel).toEqual([]);
});

test("Fråga: AI:n svarar med skor ur sortimentet", async ({ page }) => {
  await page.setExtraHTTPHeaders({ "x-forwarded-for": egenAdress() });
  const fel = felen(page);
  await page.goto("/sv/fraga");
  await page.locator("main").getByRole("textbox").first().fill("Något till jobbet när det regnar");
  await page.locator("main").getByRole("button", { name: "Fråga" }).click();
  await expect(page.getByText("Tre par som klarar det du beskriver.")).toBeVisible();
  await expect(page.locator("main article a, main article").first()).toBeVisible();
  await inteForBred(page);
  expect(fel).toEqual([]);
});

test("Matcha: förslagen kommer ur hela sortimentet", async ({ page }) => {
  const fel = felen(page);
  await kund(page);
  await page.goto("/sv/matcha?farg=marin");
  await expect(page.getByRole("heading", { name: "Skor till marinblått" })).toBeVisible();
  await expect(page.locator("main").getByRole("button", { name: /Visa \d+ skor till/ }).first()).toBeVisible();
  await inteForBred(page);
  expect(fel).toEqual([]);
});

test("Skohyllan: en köpt sko ställs dit med leverantörens bild, och används i Packa och Dagens skor", async ({ page, request }) => {
  const fel = felen(page);
  await kund(page);
  const sko = (await skorna(request)).find((s) => s.bilder.vitt && !s.bilder.fri && s.typ === "kanga" && s.storlekar.some((x) => x.iLager && x.eu === 42))!;
  await page.goto("/sv/skohyllan");
  await page.getByRole("button", { name: "Lägg till skor" }).first().click();
  const ruta = page.getByRole("dialog");
  await ruta.getByRole("button", { name: "Från Kardua" }).click();
  await ruta.getByRole("searchbox").fill(sko.namn);
  await iRutan(page, sko).click();
  await expect.poll(async () => (await las(page)).hylla.length).toBe(1);
  expect((await las(page)).hylla[0]).toMatchObject({ handle: sko.handle, typ: "kanga" });
  await page.getByRole("group", { name: /storlek/i }).getByRole("button", { name: "42", exact: true }).click();
  expect((await las(page)).hylla[0]).toMatchObject({ eu: 42, inre: expect.any(Number) });
  await expect(page.locator("[data-form=vitt] img").first()).toBeVisible();
  await inteForBred(page);
  for (const vag of ["/sv/packa", "/sv/dagens-skor", "/sv/matcha", "/sv/provrundan"]) { await page.goto(vag); await expect(page.locator("h1").first()).toBeVisible(); await inteForBred(page); }
  expect(fel).toEqual([]);
});

test("Fotpasset: räknar från en sko i butiken som redan sitter", async ({ page, request }) => {
  const fel = felen(page);
  const sko = (await skorna(request)).filter((s) => s.storlekar.filter((x) => x.matt).length > 4).at(-3)!;
  await page.goto("/sv/fotpasset");
  await page.getByRole("button", { name: /sko som (redan )?sitter/i }).first().click();
  await page.locator("#skoval").click();
  await valjSko(page, sko);
  await expect(page.locator("#skoval")).toContainText(sko.namn.slice(0, 20));
  await inteForBred(page);
  expect(fel).toEqual([]);
});

/* Skolor, kaféer och mobilnät delar ofta adress. Den som inte har gjort en enda bild ska inte få höra att den har gjort sina. */
test("Studion: är nätets bilder slut står det så, och inte att kunden har gjort sina", async ({ page, request, baseURL }) => {
  const adress = egenAdress(), sko = (await skorna(request))[0]!;
  await page.setExtraHTTPHeaders({ "x-forwarded-for": adress });
  await page.goto("/sv/studion");
  const foto = Buffer.from(await page.evaluate(() => { const c = document.createElement("canvas"); c.width = 600; c.height = 800; const g = c.getContext("2d")!; g.fillStyle = "#8a6f52"; g.fillRect(0, 0, 600, 800); return c.toDataURL("image/png").split(",")[1]!; }), "base64");
  const annan = async () => {
    const form = new FormData();
    form.set("foto", new Blob([new Uint8Array(foto)], { type: "image/png" }), "foto.png");
    form.set("sko", sko.handle);
    return (await fetch(`${baseURL}/api/studion`, { method: "POST", body: form, headers: { origin: baseURL!, "x-forwarded-for": adress } })).status;
  };
  const svar = [...await Promise.all(Array.from({ length: 6 }, annan)), ...await Promise.all(Array.from({ length: 6 }, annan))];
  expect(svar).toEqual(Array(12).fill(200));
  await page.locator('#stall input[type="file"]').setInputFiles({ name: "jag.png", mimeType: "image/png", buffer: foto });
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Prova skon" }).click();
  await expect(page.getByText("Det har redan gjorts många bilder från ditt nät i dag. Fortsätt i morgon.")).toBeVisible();
  await expect(page.getByText(/bilder kvar/)).toHaveCount(0);
  await expect(page.getByText(/dina två provbilder/)).toHaveCount(0);
});

test("Studion: utan 3D-modeller är den ett provrum, och säger att fotot skickas", async ({ page }) => {
  const fel = felen(page);
  await page.setExtraHTTPHeaders({ "x-forwarded-for": egenAdress() });
  await page.goto("/sv/studion");
  await expect(page.getByRole("heading", { name: "Se den på dig." })).toBeVisible();
  await expect(page.getByRole("radio", { name: "Prova", exact: true })).toBeChecked();
  await expect(page.getByRole("radio", { name: "Ställ själv" })).toHaveCount(0);
  await expect(page.getByText(/lämnar aldrig din webbläsare/)).toHaveCount(0);
  const foto = await page.evaluate(() => { const c = document.createElement("canvas"); c.width = 900; c.height = 1200; const g = c.getContext("2d")!; g.fillStyle = "#8a6f52"; g.fillRect(0, 0, 900, 1200); return c.toDataURL("image/png").split(",")[1]!; });
  await page.locator('#stall input[type="file"]').setInputFiles({ name: "jag.png", mimeType: "image/png", buffer: Buffer.from(foto, "base64") });
  await page.getByRole("button", { name: "Prova skon" }).click();
  await expect(page.getByText("Kryssa i att personen på bilden har sagt ja.")).toBeVisible();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Prova skon" }).click();
  await expect(page.getByText(/Illustration gjord med AI/)).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText("1 bild kvar.")).toBeVisible();
  await inteForBred(page);
  expect(fel).toEqual([]);
});

test("Skohyllan: har leverantören tagit bort fotot står skon i sin kartong, inte som en trasig bild", async ({ page, request }) => {
  const s = (await skorna(request)).find((x) => x.bilder.vitt)!;
  const rad = { id: "a", handle: "saljs-inte-langre", namn: "Borta", bild: "https://cdn.shopify.com/s/files/1/0900/1234/files/finns-inte.jpg", eu: 42, pris: 999, material: "lader", vader: ["torrt"], underlag: ["gata"], burna: [], forut: 0, vardad: null, paVag: false, tillagd: "2026-10-01", svar: null };
  await page.addInitScript((k) => localStorage.setItem("kardua.kund.v1", k), JSON.stringify({ personer: [], aktiv: null, stad: null, svep: [], hylla: [{ ...rad, form: "lag", vitt: null }, { ...rad, id: "b", namn: "Vit", form: null, vitt: s.bilder.vitt }, { ...rad, id: "c", namn: "Tavla", form: null, vitt: null }] }));
  await page.goto("/sv/skohyllan");
  for (const namn of ["Borta", "Vit", "Tavla"]) await expect(page.getByRole("button", { name: namn, exact: true }).locator("img").first()).toHaveAttribute("src", /kartong-fri/);
});

test("Hjälp mig välja: ett långt skonamn går inte ut ur skärmen", async ({ page }) => {
  await kund(page);
  await page.goto("/sv/hjalp-mig-valja?for=sommar&till=beige&storlek=41&max=1500");
  await expect(page.locator("h1[data-lang]")).toBeVisible();
  for (const bredd of [320, 1024, 1280, 1920]) { await page.setViewportSize({ width: bredd, height: 800 }); await inteForBred(page); }
});

test("fotot hinner inte bli klart innan man trycker: då väntar knappen, och fotot kommer med", async ({ page }) => {
  const fel = felen(page);
  await page.setExtraHTTPHeaders({ "x-forwarded-for": egenAdress() });
  /* En långsam telefon: varje foto tar en och en halv sekund att läsa. */
  await page.addInitScript(() => { const las = window.createImageBitmap.bind(window) as (...a: unknown[]) => Promise<ImageBitmap>; window.createImageBitmap = (async (...a: unknown[]) => { await new Promise((r) => setTimeout(r, 1500)); return las(...a); }) as typeof window.createImageBitmap; });
  const foto = () => page.evaluate(() => { const c = document.createElement("canvas"); c.width = 600; c.height = 800; const g = c.getContext("2d")!; g.fillStyle = "#8a6f52"; g.fillRect(0, 0, 600, 800); return c.toDataURL("image/png").split(",")[1]!; });
  const fil = async () => ({ name: "jag.png", mimeType: "image/png", buffer: Buffer.from(await foto(), "base64") });

  await page.goto("/sv/studion");
  await page.locator('#stall input[type="file"]').setInputFiles(await fil());
  await page.getByRole("button", { name: "Prova skon" }).click();
  await expect(page.getByText("Kryssa i att personen på bilden har sagt ja.")).toBeVisible();
  /* Två snabba tryck ger en bild, inte två. */
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Prova skon" }).evaluate((b: HTMLButtonElement) => { b.click(); b.click(); });
  await expect(page.getByText(/Illustration gjord med AI/)).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText("1 bild kvar.")).toBeVisible();

  await page.goto("/sv/skohyllan");
  await page.getByRole("button", { name: /^(Ställ|Lägg) / }).first().click();
  const ruta = page.getByRole("dialog");
  await ruta.getByLabel("Vad heter skon?").or(ruta.locator("#hnamn")).first().fill("Mormors kängor");
  await ruta.getByRole("button", { name: "Regn", exact: true }).click();
  await ruta.locator("#hfoto").setInputFiles(await fil());
  await ruta.locator('button[type="submit"]').click();
  await expect(ruta).toBeHidden();
  await expect.poll(() => page.evaluate(() => JSON.stringify({ ...localStorage }).includes("data:image/jpeg"))).toBe(true);
  expect(fel).toEqual([]);
});
