import { expect, test, type Page } from "@playwright/test";
import { felen, loggaIn, skorna } from "./hjalp";

/* Kontot: logga in, få med sig det man har sparat, se det på nästa enhet, hämta ut och radera. */
const nummer = (n: number) => `9${test.info().project.name === "mobil" ? 1 : 2}${n}${Date.now() % 1e6}`;
const maja = { id: "p", namn: "Maja", par: { vanster: { langd: 251, fel: 1 }, hoger: { langd: 253, fel: 1 }, metod: "linjal" }, uppdaterad: "2026-12-01T10:00:00.000Z" };
const med = (page: Page, kund: object) => page.addInitScript((k) => { if (!localStorage.getItem("kardua.kund.v1")) localStorage.setItem("kardua.kund.v1", k); }, JSON.stringify({ personer: [], aktiv: null, hylla: [], svep: [], stad: null, ...kund }));
const las = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("kardua.kund.v1") ?? "{}") as { personer?: { namn: string }[]; svep?: { handle: string }[] });

test("det man har sparat flyttar med in i kontot, och finns på nästa enhet", async ({ page, browser, request }) => {
  const fel = felen(page), kund = nummer(1), gillad = (await skorna(request))[3]!;
  await med(page, { personer: [maja], aktiv: "p", svep: [{ handle: gillad.handle, ja: true }] });
  await loggaIn(page, "sv", kund);
  await expect(page.getByText("Inloggad som kund@exempel.invalid")).toBeVisible();
  await expect(page.getByText("Fotpasset för Maja")).toBeVisible();
  await expect(page.getByText(/^Senast sparat/)).toBeVisible();
  const annan = await browser.newContext({ baseURL: "http://localhost:3105" }), telefon = await annan.newPage();
  await loggaIn(telefon, "sv", kund);
  await expect(telefon.getByText("Fotpasset för Maja")).toBeVisible();
  expect((await las(telefon)).svep?.map((s) => s.handle)).toEqual([gillad.handle]);
  /* Det som ändras på den ena enheten finns på den andra när den öppnas igen. */
  await telefon.goto("/sv/fotpasset");
  await telefon.getByRole("button", { name: "Ta bort Maja" }).click();
  await expect.poll(async () => { await page.reload(); await page.waitForTimeout(1500); return (await las(page)).personer?.length; }, { timeout: 25_000 }).toBe(0);
  await annan.close();
  expect(fel).toEqual([]);
});

/* Hyllan kan ha många foton. De får bara laddas upp när något är ändrat. */
test("kontot laddas inte upp igen när inget är ändrat", async ({ page }) => {
  const sko = { id: "s1", handle: null, namn: "Mina gamla", eu: 42, inre: 268.5, pris: 1200, material: "lader", vader: ["regn"], underlag: [], burna: ["2026-12-30"], vardad: "2026-12-01", paVag: false, tillagd: "2026-11-01", svar: "perfekt" };
  await med(page, { personer: [maja], aktiv: "p", hylla: [sko], svep: [{ handle: "backe", ja: true }], stad: "Uppsala" });
  await loggaIn(page, "sv", nummer(7));
  await expect(page.getByText(/^Senast sparat/)).toBeVisible();
  const upp: string[] = [];
  page.on("request", (r) => { if (r.method() === "PUT") upp.push(r.postData() ?? ""); });
  for (const vag of ["/sv/konto", "/sv/skor", "/sv/konto"]) {
    const hamtat = page.waitForResponse((r) => r.url().includes("/api/konto/data"));
    await page.goto(vag);
    await hamtat;
    await page.waitForTimeout(600);
  }
  expect(upp).toEqual([]);
});

/* På ett långsamt nät hinner man gå vidare innan sidan har sparat klart. */
test("det man tar bort på en ny enhet är borta, även om man går vidare direkt", async ({ page, browser }) => {
  const kund = nummer(5);
  await med(page, { personer: [maja], aktiv: "p" });
  await loggaIn(page, "sv", kund);
  await expect(page.getByText(/^Senast sparat/)).toBeVisible();
  const annan = await browser.newContext({ baseURL: "http://localhost:3105" }), telefon = await annan.newPage();
  let langsamt = true;
  await telefon.route("**/api/konto/data*", async (r) => { if (langsamt) await new Promise((k) => setTimeout(k, r.request().method() === "PUT" ? 6000 : 1500)); await r.continue().catch(() => {}); });
  await loggaIn(telefon, "sv", kund);
  await expect(telefon.getByText("Fotpasset för Maja")).toBeVisible();
  await telefon.goto("/sv/fotpasset");
  await telefon.getByRole("button", { name: "Ta bort Maja" }).click();
  langsamt = false;
  await expect.poll(async () => { await page.reload(); await page.waitForTimeout(1500); return (await las(page)).personer?.length; }, { timeout: 25_000 }).toBe(0);
  expect((await las(telefon)).personer).toHaveLength(0);
  await annan.close();
});

/* Två telefoner öppna samtidigt. Ingen av dem får skriva över det den andra nyss gjorde. */
test("två enheter som ändrar samtidigt får båda ändringarna, och en dag som ångras är borta på båda", async ({ page, browser }) => {
  const kund = nummer(6), sko = { id: "s1", handle: null, namn: "Mina gamla", eu: 42, material: "lader", vader: [], underlag: [], burna: ["2026-12-30"], vardad: null, paVag: false, tillagd: "2026-11-01" };
  const hyllan = (p: Page) => p.evaluate(() => (JSON.parse(localStorage.getItem("kardua.kund.v1") ?? "{}") as { hylla?: { id: string; namn: string; burna: string[] }[] }).hylla ?? []);
  const skriv = (p: Page, f: string) => p.evaluate((kod) => { const k = JSON.parse(localStorage.getItem("kardua.kund.v1")!); new Function("k", kod)(k); localStorage.setItem("kardua.kund.v1", JSON.stringify(k)); }, f);
  await med(page, { hylla: [sko] });
  await loggaIn(page, "sv", kund);
  await expect(page.getByText(/^Senast sparat/)).toBeVisible();
  const annan = await browser.newContext({ baseURL: "http://localhost:3105" }), telefon = await annan.newPage();
  await loggaIn(telefon, "sv", kund);
  await expect.poll(async () => (await hyllan(telefon)).length).toBe(1);
  /* Den ena ångrar dagen och den andra lägger till ett par, utan att ha hört av varandra. */
  await skriv(page, "k.hylla[0].burna = []");
  await skriv(telefon, `k.hylla.push({ ...k.hylla[0], id: "s2", namn: "Nya" })`);
  await Promise.all([page.reload(), telefon.reload()]);
  for (const p of [page, telefon]) {
    await expect.poll(async () => { await p.reload(); await p.waitForTimeout(1200); return (await hyllan(p)).map((s) => `${s.id}:${s.id === "s1" ? s.burna.length : ""}`).sort(); }, { timeout: 25_000 }).toEqual(["s1:0", "s2:"]);
  }
  await annan.close();
});

test("ordrarna syns med rätt val, och ångra tar med ordernumret", async ({ page }) => {
  await loggaIn(page);
  await expect(page.getByText("Hej Alva.")).toBeVisible();
  const rader = page.getByRole("listitem").filter({ hasText: /#10\d\d/ });
  await expect(rader).toHaveCount(3);
  await rader.first().getByRole("link", { name: "Ångra köpet" }).click();
  await expect(page.getByLabel("Ordernummer")).toHaveValue(/^#10\d\d$/);
});

test("allt går att hämta ut och radera, och utloggad är man utloggad", async ({ page }) => {
  await med(page, { personer: [maja], aktiv: "p" });
  await loggaIn(page, "sv", nummer(2));
  await expect(page.getByText(/^Senast sparat/)).toBeVisible();
  const fil = page.waitForEvent("download");
  await page.getByRole("button", { name: "Hämta ut allt" }).click();
  expect((await fil).suggestedFilename()).toMatch(/\.json$/);
  await page.getByRole("button", { name: "Radera allt" }).click();
  await page.getByRole("button", { name: "Ja, radera" }).click();
  await expect(page.getByText("Allt är raderat.")).toBeVisible();
  expect((await (await page.request.get("/api/konto/data")).json()).data?.personer ?? []).toEqual([]);
  await page.getByRole("link", { name: "Logga ut" }).or(page.getByRole("button", { name: "Logga ut" })).click();
  await expect(page.getByRole("link", { name: "Logga in med mejl" }).or(page.getByRole("button", { name: "Logga in med mejl" }))).toBeVisible();
  expect((await page.request.get("/api/konto/data")).status()).toBe(401);
});

test("ingen annan sida kan läsa eller ändra kontot", async ({ page }) => {
  await loggaIn(page, "sv", nummer(3));
  for (const [metod, vag] of [["put", "/api/konto/data"], ["delete", "/api/konto/data"], ["post", "/api/kassa"], ["post", "/api/bevaka"], ["post", "/api/angra"]] as const) {
    const svar = await page.request[metod](vag, { headers: { origin: "https://ont.example" }, data: {} });
    expect(svar.status(), vag).toBe(403);
  }
  const kakor = (await page.context().cookies()).filter((k) => k.name.startsWith("kardua_"));
  expect(kakor.length).toBeGreaterThan(0);
  for (const k of kakor) expect(k, k.name).toMatchObject({ httpOnly: true, sameSite: "Lax" });
});
