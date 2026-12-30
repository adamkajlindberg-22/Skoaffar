import { expect, test, type Page } from "@playwright/test";

/* Det nya i verktygen, så som en kund använder dem. */
const kund = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("kardua.kund.v1") ?? "null"));
const sko = (over = {}) => ({ id: "a", handle: "trapp", namn: "Trapp", bild: "/bilder/trapp-fri.webp", form: "hog", eu: 42, pris: 1800, material: "lader", vader: ["regn", "slask", "minusgrader"], underlag: ["gata"], burna: [], forut: 9, vardad: null, paVag: false, tillagd: "2026-10-01", svar: null, ...over });
const med = (page: Page, k: object) => page.addInitScript((v) => { if (!localStorage.getItem("kardua.kund.v1")) localStorage.setItem("kardua.kund.v1", JSON.stringify(v)); }, { personer: [], aktiv: null, hylla: [], svep: [], stad: null, ...k });
const fotter = { personer: [{ id: "p", namn: "Maja", par: { vanster: { langd: 264, fel: 2 }, hoger: { langd: 267, fel: 2 }, metod: "linjal" }, uppdaterad: "2026-12-20T10:00:00Z" }], aktiv: "p" };

test("verktygslådan leder till alla sexton verktyg och minns var man är", async ({ page }) => {
  await med(page, { ...fotter, hylla: [sko()], svep: [{ handle: "omvag", ja: true }] });
  await page.goto("/sv/verktyg");
  const main = page.locator("main");
  await expect(main.locator("a[href]")).toHaveCount(16);
  await expect(main.getByText("Maja, 267 mm")).toBeVisible();
  await expect(main.getByText("1 gillad sko")).toBeVisible();
  await expect(main.getByText("1 par på hyllan")).toBeVisible();
  for (const href of await main.locator("a[href]").evaluateAll((a) => a.map((x) => x.getAttribute("href")!))) expect((await page.request.get(href)).status(), href).toBe(200);
});

test("sidorna får veta vad som är igång", async ({ request }) => {
  const l = await (await request.get("/api/lage")).json();
  expect(Object.keys(l).sort()).toEqual(["ai", "bevaka", "konto", "studio", "vader"]);
  for (const v of Object.values(l)) expect(typeof v).toBe("boolean");
});

test("Studion ställer skon i ett eget foto och sparar en bild", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/sv/studion");
  const duk = page.locator("#stall canvas");
  await expect(duk).toBeVisible({ timeout: 20_000 });
  const png = await page.evaluate(() => {
    const c = document.createElement("canvas"); c.width = 1200; c.height = 900;
    const g = c.getContext("2d")!; g.fillStyle = "#8a6f52"; g.fillRect(0, 0, 1200, 900);
    return c.toDataURL("image/png").split(",")[1]!;
  });
  await page.locator('#stall input[type="file"]').first().setInputFiles({ name: "hallen.png", mimeType: "image/png", buffer: Buffer.from(png, "base64") });
  await expect(page.locator("#stall img").first()).toHaveAttribute("src", /^(blob|data):/);
  const spara = page.locator("#stall").getByRole("button", { name: "Spara bilden" });
  await expect(spara).toBeEnabled({ timeout: 40_000 });
  const fil = page.waitForEvent("download", { timeout: 30_000 });
  await spara.click();
  expect((await fil).suggestedFilename()).toMatch(/\.jpg$/);
});

test("Fråga minns det man sagt när man ändrar en sak", async ({ page }) => {
  await page.goto("/sv/fraga?q=" + encodeURIComponent("Svarta sneakers"));
  const svar = page.locator("main");
  await expect(svar.getByRole("link", { name: /Sent/ }).first()).toBeVisible({ timeout: 15_000 });
  await page.getByRole("button", { name: "Samma, men i vit" }).click();
  await expect(svar.getByRole("link", { name: /Kvarter/ }).first()).toBeVisible({ timeout: 15_000 });
});

test("det man gillar i svepet går att se och jämföra i butiken", async ({ page }) => {
  await med(page, { svep: [{ handle: "omvag", ja: true }, { handle: "kvarter", ja: true }, { handle: "sent", ja: false }] });
  await page.goto("/sv/skor?gillade=1&sitter=0");
  await expect(page.getByText("2 skor.")).toBeVisible();
  await page.goto("/sv/skor/sneakers/sent");
  await page.getByRole("button", { name: /^Gilla/ }).first().click();
  await expect.poll(async () => (await kund(page)).svep.filter((s: { ja: boolean }) => s.ja).length).toBe(3);
  await page.goto("/sv/skor?gillade=1&sitter=0");
  await expect(page.getByText("3 skor.")).toBeVisible();
});

test("Dagens skor väljer ur hyllan efter vädret man trycker på", async ({ page }) => {
  await med(page, { hylla: [sko(), sko({ id: "b", handle: "omvag", namn: "Omväg", form: "lag", vader: ["torrt", "varme"], bild: "/bilder/omvag-fri.webp" })] });
  await page.goto("/sv/dagens-skor");
  const main = page.locator("main");
  await main.getByRole("button", { name: "Slask" }).click();
  await expect(main.getByRole("heading", { name: /Trapp/ }).first()).toBeVisible();
  await main.getByRole("button", { name: "Torrt" }).click();
  await expect(main.getByRole("heading", { name: /Omväg/ }).first()).toBeVisible();
});

test("en glömd dag på hyllan ändrar priset per gång", async ({ page }) => {
  await med(page, { hylla: [sko()] });
  await page.goto("/sv/skohyllan");
  await expect(page.getByText("200 kr per gång")).toBeVisible();
  await page.locator('main [aria-pressed="false"]').filter({ hasText: /\d/ }).first().click();
  await expect(page.getByText("180 kr per gång")).toBeVisible();
  expect((await kund(page)).hylla[0].burna).toHaveLength(1);
});

test("skötseln bockas av steg för steg, och bara rätt syssla tar bort påminnelsen", async ({ page }) => {
  await med(page, { hylla: [sko()] });
  await page.goto("/sv/skovard");
  const klar = async () => { for (const n of [1, 2, 3]) await page.getByRole("button", { name: `Klart med steg ${n}` }).click(); };
  await page.getByRole("button", { name: "Starta tio minuter" }).click();
  await expect(page.getByText(/9:5\d kvar/)).toBeVisible();
  await klar();
  await expect(page.getByText("Trapp behöver också impregneras.")).toBeVisible();
  expect((await kund(page)).hylla[0].vardad).toBeNull();
  await page.getByRole("button", { name: "Visa hur" }).click();
  await klar();
  await page.getByRole("group", { name: /Vilka skor/ }).getByRole("button", { name: /Trapp/ }).click();
  await expect.poll(async () => (await kund(page)).hylla[0].vardad).not.toBeNull();
});

test("måtten går att skicka till någon annan, som väljer själv om de ska sparas", async ({ page }) => {
  await page.goto("/sv/fotpasset#matt?v=264&h=267&vb=98&n=Maja");
  const spara = page.getByRole("button", { name: /Spara/ }).first();
  await expect(page.getByText(/Maja/).first()).toBeVisible();
  expect((await kund(page))?.personer ?? []).toHaveLength(0);
  await spara.click();
  await expect.poll(async () => (await kund(page)).personer[0]?.par.vanster).toMatchObject({ langd: 264, bredd: 98 });
  expect(page.url()).not.toContain("264");
});

test("röntgen i 3D visar kundens egen fot", async ({ page }) => {
  test.setTimeout(60_000);
  await med(page, fotter);
  /* Kängan har ingen bild från sidan. Då visas den i 3D direkt. */
  await page.goto("/sv/skorontgen?sko=trapp");
  await expect(page.locator("main canvas").first()).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole("radio", { name: "I 3D" })).toHaveCount(0);
  await expect(page.getByText("42 sitter.").first()).toBeVisible();
});

test("varje sort har sin egen genomlysning, från sidan och uppifrån", async ({ page }) => {
  await med(page, fotter);
  for (const [sko, form] of [["premiar", "pump"], ["pol", "gummistovel"], ["brygga", "sandal"]] as const) {
    await page.goto(`/sv/skorontgen?sko=${sko}`);
    await expect(page.locator(`main img[src*="${sko}-rontgen"]`).first()).toBeAttached();
    await expect(page.locator(`main img[src*="ovan-${form}"]`).first()).toBeAttached();
    await page.getByRole("button", { name: "Genomlys hela skon" }).click();
    await expect(page.getByRole("button", { name: "Tillbaka till dagsljus" })).toBeVisible();
  }
});

test("lampan ligger på skon och går att dra på produktsidan för en sko från skoväggen", async ({ page }) => {
  await page.goto("/sv/skor/stovlar/pol");
  await expect(page.getByRole("button", { name: "Röntgen", exact: true })).toBeVisible();
  await expect(page.getByText("Dra lampan över skon.")).toBeAttached();
  /* Skon har ingen 3D-modell, så sidan ska inte lova att den går att ställa på golvet med kameran. */
  await expect(page.getByText(/Rikta mobilen mot golvet/)).toHaveCount(0);
  await expect(page.getByText(/Ställ skon i ett foto av ditt golv/)).toBeVisible();
});

test("gummi får egna råd, utan impregnering", async ({ page }) => {
  await page.goto("/sv/skovard");
  await page.getByRole("button", { name: "Gummi" }).click();
  await expect(page.getByRole("heading", { name: "Skölj av leran." })).toBeVisible();
  await expect(page.getByRole("button", { name: "Impregnera" })).toHaveCount(0);
  for (const n of [1, 2, 3]) await page.getByRole("button", { name: `Klart med steg ${n}` }).click();
  await expect(page.getByText("Rena stövlar. Mer än så behöver gummi inte.")).toBeVisible();
});

test("Jämför delar in skorna efter sort och ritar båda i sin egen form", async ({ page }) => {
  await page.goto("/sv/jamfor?a=premiar&b=stig");
  /* Rutan har alla sorter att välja bland, och sökningen hittar skon direkt. */
  await page.locator("#sko-a").click();
  await expect(page.getByRole("dialog").getByRole("searchbox")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.locator('main img[src*="ovan-pump"]').first()).toBeAttached();
  await page.getByRole("button", { name: "Byt plats" }).click();
  await expect(page.locator('main img[src*="ovan-kanga"]').first()).toBeAttached();
});

/* Byter man app kan telefonen ta tillbaka grafikkortet. Förut var skon borta när man kom tillbaka. */
test("skon i Studion finns kvar när telefonen har lånat grafikkortet", async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto("/sv/studion");
  const duk = page.locator("#stall canvas");
  await expect(duk).toHaveAttribute("data-klar", "true", { timeout: 40_000 });
  /* Medelljuset i skons bild, och hur stor del av duken som är målad. */
  const prov = () => duk.evaluate((c: HTMLCanvasElement) => {
    const liten = Object.assign(document.createElement("canvas"), { width: 64, height: 64 });
    const g = liten.getContext("2d")!;
    g.drawImage(c, 0, 0, 64, 64);
    const d = g.getImageData(0, 0, 64, 64).data;
    let ljus = 0, malat = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3]! > 200) { malat++; ljus += d[i]! + d[i + 1]! + d[i + 2]!; }
    return { malat, ljus: malat ? ljus / malat / 3 : 0 };
  });
  await expect.poll(async () => (await prov()).malat).toBeGreaterThan(40);
  /* På en långsam dator kan ljuset från fotot komma efter skon. Mät först när bilden står still. */
  let fore = await prov();
  await expect.poll(async () => { const forra = fore; await page.waitForTimeout(600); fore = await prov(); return JSON.stringify(fore) === JSON.stringify(forra); }, { timeout: 20_000 }).toBe(true);
  await duk.evaluate(async (c: HTMLCanvasElement) => {
    for (const h of ["webglcontextlost", "webglcontextrestored"]) c.addEventListener(h, () => { c.dataset.lan = `${c.dataset.lan ?? ""} ${h}`; });
    const lan = c.getContext("webgl2")!.getExtension("WEBGL_lose_context")!;
    lan.loseContext();
    await new Promise((r) => setTimeout(r, 300));
    lan.restoreContext();
  });
  /* Går det fel står det vad som syntes, eftersom det bara har hänt på GitHubs datorer. */
  await expect.poll(async () => {
    const p = await prov();
    return Math.abs(p.malat - fore.malat) + Math.abs(p.ljus - fore.ljus) < 4 ? "som förut" : JSON.stringify({ fore, nu: p, lan: await duk.evaluate((c: HTMLCanvasElement) => [c.dataset.lan, c.getContext("webgl2")?.isContextLost(), c.width, c.height]) });
  }, { timeout: 20_000 }).toBe("som förut");
});
