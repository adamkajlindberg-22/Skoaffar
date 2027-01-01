import { expect, test, type Browser, type Page } from "@playwright/test";

const kund = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("kardua.kund.v1") ?? "null"));

async function mat(page: Page, vanster: string, hoger: string) {
  await page.goto("/sv/fotpasset");
  await page.getByLabel(/Vänster fot/).fill(vanster);
  await page.getByRole("button", { name: "Nästa" }).click();
  await page.getByLabel(/Höger fot/).fill(hoger);
  await page.getByRole("button", { name: "Nästa" }).click();
  await page.getByRole("button", { name: "Spara fotpasset" }).click();
  await expect(page.getByRole("heading", { name: /så här långa är dina fötter/ })).toBeVisible();
}

test("måtten följer med från fotpasset till butiken", async ({ page }) => {
  await mat(page, "26,4", "267");
  await expect(page.locator("main").getByText("267 mm").first()).toBeVisible();
  expect((await kund(page)).personer[0].par.hoger.langd).toBe(267);
  await page.goto("/sv/skor/sneakers/omvag");
  await expect(page.getByText("42 sitter.").first()).toBeVisible();
  await page.goto("/sv/skor");
  await expect(page.getByText("42 sitter").first()).toBeVisible();
  await expect(page.getByText(/1 (sko )?saknar innermått/)).toBeVisible();
});

test("ett orimligt mått stoppas med en förklaring", async ({ page }) => {
  await page.goto("/sv/fotpasset");
  await page.getByLabel(/Vänster fot/).fill("90");
  await page.getByRole("button", { name: "Nästa" }).click();
  await expect(page.getByLabel(/Vänster fot/)).toHaveAttribute("aria-invalid", "true");
});

test("skon går att lägga i korgen men aldrig att betala i exempelbutiken", async ({ page }) => {
  await page.goto("/sv/skor/sneakers/omvag");
  await page.getByRole("radio", { name: "42" }).click();
  await page.getByRole("button", { name: /Lägg 42 i varukorgen/ }).first().click();
  const korg = page.getByRole("dialog", { name: "Varukorg" });
  await expect(korg.getByText("Omväg").first()).toBeVisible();
  await expect(korg.getByText(/exempelbutik/)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(korg).toBeHidden();
  await page.goto("/sv/varukorg");
  await expect(page.locator("main").getByText("1 299 kr").first()).toBeVisible();
  await page.getByRole("button", { name: /En till/ }).click();
  await expect(page.locator("main").getByText("2 598 kr").first()).toBeVisible();
  await page.getByRole("button", { name: /En färre/ }).click();
  await expect(page.locator("main").getByText("1 299 kr").first()).toBeVisible();
  await page.getByRole("button", { name: /En färre|Ta bort/ }).first().click();
  await expect(page.locator("main").getByText("Korgen är tom.")).toBeVisible();
});

test("en slut storlek går inte att köpa", async ({ page }) => {
  await page.goto("/sv/skor/sneakers/omvag");
  await page.getByRole("radio", { name: /45/ }).click();
  await expect(page.getByRole("button", { name: /Lägg 45/ })).toHaveCount(0);
});

test("en sko på hyllan räknar dagarna man haft den", async ({ page }) => {
  await page.goto("/sv/skohyllan");
  await page.getByRole("button", { name: "Lägg till skor" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Från Kardua" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Omväg" }).click();
  await expect.poll(async () => (await kund(page))?.hylla.length).toBe(1);
  await page.getByRole("button", { name: "Jag hade dem i dag" }).click();
  await expect.poll(async () => (await kund(page)).hylla[0].burna.length).toBe(1);
});

/** Så många kort omgången har. Med få modeller blir den kortare än femton. */
const omgang = async (page: Page) => Number((await page.getByText(/^1 av \d+/).first().innerText()).match(/av (\d+)/)![1]);

test("svepet slutar med en smak och skor", async ({ page }) => {
  await page.goto("/sv/svep");
  await page.getByRole("button", { name: "Svep själv" }).click();
  const antal = await omgang(page);
  for (let i = 0; i < antal; i++) {
    await page.getByRole("button", { name: i % 2 ? "Nästa" : "Gilla", exact: true }).click();
    await page.waitForTimeout(420);
  }
  await expect.poll(async () => (await kund(page))?.svep.length).toBe(antal);
  await expect(page.getByRole("button", { name: "Svep igen" })).toBeVisible();
});

test("sökningen förstår vanliga meningar", async ({ page }) => {
  await page.goto("/sv/fraga?q=" + encodeURIComponent("Något vitt till ett bröllop på gräs, under 1 500 kronor"));
  await expect(page.getByRole("link", { name: /Kvarter/ }).first()).toBeVisible({ timeout: 15_000 });
});

test("frågor om ont i foten får ingen diagnos", async ({ page }) => {
  await page.goto("/sv/fraga?q=" + encodeURIComponent("Jag har ont i hälen när jag går"));
  await expect(page.locator("main").getByText(/1177/).first()).toBeVisible({ timeout: 15_000 });
});

test("att ångra kräver två fält och ger aldrig falskt besked", async ({ page }) => {
  await page.goto("/sv/angra");
  await page.getByRole("button", { name: /Bekräfta/ }).click();
  await expect(page.getByLabel("Ordernummer")).toBeFocused();
  await page.getByLabel("Ordernummer").fill("#1024");
  await page.getByLabel("Mejladress").fill("namn@exempel.se");
  await page.getByRole("button", { name: /Bekräfta/ }).click();
  await expect(page.getByRole("alert").filter({ hasText: "inte mottagen" })).toBeVisible();
});

test("ångran ger ett kvitto direkt och frågar om orsaken efteråt", async ({ page }) => {
  await page.route("**/api/angra", (r) => r.fulfill({ json: { ok: true, id: "3b241101-e2bb-4255-8caf-4136c566a962", kvitto: true, tid: "27 december 2026 20:10", mejl: null } }));
  await page.goto("/sv/angra?order=%231024");
  await expect(page.getByLabel("Ordernummer")).toHaveValue("#1024");
  await page.getByLabel("Mejladress").fill("namn@exempel.se");
  await page.getByRole("button", { name: /Bekräfta/ }).click();
  await expect(page.getByRole("heading", { name: "Du har ångrat köpet." })).toBeFocused();
  await expect(page.getByText("27 december 2026 20:10")).toBeVisible();
  await page.getByRole("button", { name: "För liten" }).click();
  await expect(page.getByRole("link", { name: /vilken storlek/ })).toBeVisible();
});

test("allt som är sparat går att radera", async ({ page }) => {
  await mat(page, "264", "267");
  await page.goto("/sv/konto");
  await page.getByRole("button", { name: "Radera allt" }).click();
  await page.getByRole("button", { name: "Ja, radera" }).click();
  await expect(page.getByText("Allt är raderat.")).toBeVisible();
  expect((await kund(page)).personer).toEqual([]);
});

test("språkbytet stannar på samma sida", async ({ page }) => {
  await page.goto("/sv/skor/kangor/trapp");
  await page.getByRole("contentinfo").getByRole("link", { name: /English/ }).click();
  await expect(page).toHaveURL(/\/en\/shoes\/kangor\/trapp$/);
});

test("rörelse avstängd ger stillbilder och inga filmer", async ({ browser }) => {
  const c = await browser.newContext({ reducedMotion: "reduce" });
  const page = await c.newPage();
  await page.goto("/sv/om-oss");
  await page.waitForTimeout(800);
  await expect(page.locator("video")).toHaveCount(0);
  await c.close();
});

test("främmande sidor kan inte använda våra verktyg", async ({ request }) => {
  const svar = await request.post("/api/angra", { headers: { origin: "https://ont.example" }, data: { ordernummer: "1", epost: "a@b.se" } });
  expect(svar.status()).toBe(403);
});

test("lampan tänds först när röntgenbilden har laddats", async ({ page }) => {
  let slapp = () => {};
  const vanta = new Promise<void>((k) => { slapp = k; });
  await page.route(/hero-rontgen/, async (r) => { await vanta; await r.continue(); });
  await page.goto("/sv", { waitUntil: "domcontentloaded" });
  const ring = page.locator('[class*="ring"]').first();
  await page.waitForTimeout(800);
  await expect(ring).toHaveCSS("opacity", "0");
  slapp();
  await expect(ring).toHaveCSS("opacity", "1");
});

test("en sko utan röntgenbild visar fotot utan tom lampa", async ({ page }) => {
  await page.goto("/sv/skor/kangor/backe");
  const foto = page.locator("[data-start] img").first();
  await expect(foto).toBeVisible();
  await expect.poll(() => foto.evaluate((b: HTMLImageElement) => b.complete && b.naturalWidth > 0)).toBe(true);
  await page.waitForTimeout(800);
  await expect(page.locator('[data-start] ~ div [class*="ring"]').first()).toHaveCSS("opacity", "0");
});

test("varukorgen fungerar bakom en mellanserver men inte från en främmande sida", async ({ request, baseURL }) => {
  const lagg = (origin: string) => request.post("/api/korg", { headers: { origin, "x-forwarded-host": "kardua-3000.app.github.dev" }, data: { variantId: "exempel/omvag/42" } });
  expect((await lagg("https://kardua-3000.app.github.dev")).status()).toBe(200);
  expect((await lagg(baseURL!)).status()).toBe(200);
  expect((await lagg("https://exempel.invalid")).status()).toBe(403);
});

/* Låtsas vara olika enheter: vilka format som går att spela, och om enheten har en krets för dem. */
const enhet = async (browser: Browser, { bredd = 2560, hojd = 1440, tathet = 1, karnor = 4, av1 = "", hevc = "", mobil = false, tappar = 0 }) => {
  const c = await browser.newContext({ viewport: { width: bredd, height: hojd }, deviceScaleFactor: tathet, isMobile: mobil, hasTouch: mobil });
  await c.addInitScript(({ karnor, av1, hevc, tappar }) => {
    HTMLVideoElement.prototype.getVideoPlaybackQuality = function () { const n = Math.round(this.currentTime * 24); return { totalVideoFrames: n, droppedVideoFrames: Math.round(n * tappar), creationTime: 0, corruptedVideoFrames: 0 }; };
    Object.defineProperty(navigator, "hardwareConcurrency", { get: () => karnor });
    navigator.mediaCapabilities.decodingInfo = async (f) => {
      const kan = f.video!.contentType.includes("av01") ? av1 : hevc;
      return { supported: kan !== "", smooth: kan !== "" && kan !== "hackar", powerEfficient: kan === "krets" } as MediaCapabilitiesDecodingInfo;
    };
  }, { karnor, av1, hevc, tappar });
  const page = await c.newPage();
  const vald = async (vag: string) => {
    const film = page.waitForRequest(/\/slinga\/.*\.mp4/);
    await page.goto(vag);
    return new URL((await film).url()).pathname.replace("/slinga/", "");
  };
  return { page, vald, stang: () => c.close() };
};
for (const [namn, e, fil] of [
  ["krets för AV1 ger 4K", { av1: "krets", hevc: "krets" }, "kat-kangor-4k-av1.mp4"],
  ["krets bara för HEVC, som i många Mac, ger 4K", { av1: "mjukt", hevc: "krets", karnor: 8 }, "kat-kangor-4k-hevc.mp4"],
  ["en stark dator utan krets ger 4K", { av1: "mjukt", karnor: 8 }, "kat-kangor-4k-av1.mp4"],
  ["en svag dator utan krets ger HD", { av1: "mjukt", karnor: 4 }, "kat-kangor-hd.mp4"],
  ["en dator där 4K hackar får HD", { av1: "hackar", karnor: 16 }, "kat-kangor-hd.mp4"],
  ["en telefon utan krets får HD, för batteriets skull", { av1: "mjukt", karnor: 8, bredd: 390, hojd: 844, tathet: 3, mobil: true }, "kat-kangor-hd.mp4"],
  ["en liten skärm får HD, som redan är skarpare än skärmen", { av1: "krets", bredd: 1440, hojd: 900 }, "kat-kangor-hd.mp4"],
] as const) {
  test(`filmens skärpa: ${namn}`, async ({ browser }, info) => {
    test.skip(info.project.name !== "dator", "Testet bestämmer själv vilken enhet det gäller");
    const { vald, stang } = await enhet(browser, e);
    expect(await vald("/sv/skor/kangor")).toBe(fil);
    await stang();
  });
}

test("en 4K-film som hackar byts till HD, även på nästa sida", async ({ browser }, info) => {
  test.skip(info.project.name !== "dator", "Testet bestämmer själv vilken enhet det gäller");
  const { page, vald, stang } = await enhet(browser, { av1: "mjukt", karnor: 8, tappar: 0.3 });
  expect(await vald("/sv/skor/kangor")).toBe("kat-kangor-4k-av1.mp4");
  await expect(page.locator("video").first()).toHaveAttribute("src", /kat-kangor-hd\.mp4$/, { timeout: 15_000 });
  await page.getByRole("link", { name: "Skovård" }).first().click();
  await expect(page.locator("video").first()).toHaveAttribute("src", /skovard-hd\.mp4$/);
  await stang();
});
/* En film som nästan står still tappar inga rutor. Då är det klockan som avslöjar den. */
for (const [hur, fart] of [["står still", 0.1], ["går i halv fart", 0.5]] as const) test(`en 4K-film som ${hur} byts till HD`, async ({ browser }, info) => {
  test.skip(info.project.name !== "dator", "Testet bestämmer själv vilken enhet det gäller");
  const { page, vald, stang } = await enhet(browser, { av1: "krets", tappar: 0 });
  await page.addInitScript((fart) => { const spela = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { if (this.src.includes("-4k-")) this.playbackRate = fart; return spela.call(this); }; }, fart);
  expect(await vald("/sv/skor/kangor")).toBe("kat-kangor-4k-av1.mp4");
  await expect(page.locator("video").first()).toHaveAttribute("src", /kat-kangor-hd\.mp4$/, { timeout: 15_000 });
  await stang();
});
test("en 4K-film som flyter får vara kvar", async ({ browser, browserName }, info) => {
  test.skip(browserName !== "chromium", "Maskinen på GitHub orkar inte spela 4K i de andra motorerna, och då ska filmen bytas");
  test.skip(info.project.name !== "dator", "Testet bestämmer själv vilken enhet det gäller");
  const { page, vald, stang } = await enhet(browser, { av1: "krets", tappar: 0.05 });
  /* Filmen är den lätta, fast den heter 4K. Annars mäter provet hur mycket datorn har att göra just nu. */
  await page.route(/-4k-\w+\.mp4/, (r) => r.continue({ url: r.request().url().replace(/-4k-\w+/, "-hd") }));
  expect(await vald("/sv/skor/kangor")).toBe("kat-kangor-4k-av1.mp4");
  await expect.poll(() => page.locator("video").first().evaluate((v: HTMLVideoElement) => v.currentTime), { timeout: 15_000, intervals: [100] }).toBeGreaterThan(3.2);
  await expect(page.locator("video").first()).toHaveAttribute("src", /4k-av1/);
  await stang();
});
test("startsidan är aldrig bredare än en liten telefon", async ({ browser }, info) => {
  test.skip(info.project.name !== "mobil", "Gäller telefoner");
  for (const sprak of ["sv", "en"]) {
    const c = await browser.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });
    const page = await c.newPage();
    await page.goto(`/${sprak}`);
    expect(await page.evaluate(() => innerWidth), sprak).toBe(360);
    await c.close();
  }
});
