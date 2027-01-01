import { expect, test, type Page } from "@playwright/test";
import { tidigaTryck } from "../src/lib/tidigatryck";

/* Småsakerna som gör att det går lätt: markören står rätt, inget är tomt och inget ligger utanför bild. */
const med = (page: Page, k: object) => page.addInitScript((v) => { if (!localStorage.getItem("kardua.kund.v1")) localStorage.setItem("kardua.kund.v1", JSON.stringify(v)); }, { personer: [], aktiv: null, hylla: [], svep: [], stad: null, ...k });
const fotter = { personer: [{ id: "p", namn: "Maja", par: { vanster: { langd: 264, fel: 2 }, hoger: { langd: 267, fel: 2 }, metod: "linjal" }, uppdaterad: "2026-12-20T10:00:00Z" }], aktiv: "p" };

/** Genvägen till sökningen. Tangenten räknas först när sidan har vaknat, så den trycks tills rutan öppnas. */
const snabbsok = (page: Page) => expect(async () => {
  await page.keyboard.press("/");
  await expect(page.getByRole("dialog")).toBeVisible({ timeout: 700 });
}).toPass({ timeout: 10_000 });

test("sökrutan går att skriva i direkt och stängs med Escape", async ({ page }) => {
  await page.goto("/sv/skor");
  await page.getByRole("button", { name: "Sök", exact: true }).first().click();
  const falt = page.locator("#sok");
  await expect(falt).toBeFocused();
  await page.keyboard.type("kängor för regn");
  await expect(falt).toHaveValue("kängor för regn");
  await expect(page.getByRole("dialog").getByRole("article").first()).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(falt).toHaveCount(0);
});

test("sökrutan leder till kontot, som annars bara finns i sidfoten på telefon", async ({ page }) => {
  await page.goto("/sv");
  await snabbsok(page);
  await page.getByRole("dialog").getByRole("link", { name: "Ditt konto" }).click();
  await expect(page).toHaveURL(/\/sv\/konto$/);
  await expect(page.locator("main").getByRole("link", { name: "Mät fötterna" })).toBeVisible();
});

test("en tom varukorg visar skor, helst dem man har gillat", async ({ page }) => {
  await page.goto("/sv/varukorg");
  await expect(page.getByRole("heading", { name: "Skor vi själva hade valt" })).toBeVisible();
  await expect(page.locator("main").getByRole("article")).toHaveCount(4);
  await page.evaluate(() => localStorage.setItem("kardua.kund.v1", JSON.stringify({ personer: [], aktiv: null, hylla: [], svep: [{ handle: "torg", ja: true }, { handle: "omvag", ja: false }], stad: null })));
  await page.reload();
  await expect(page.getByRole("heading", { name: "Du har gillat" })).toBeVisible();
  await expect(page.locator("main").getByRole("article")).toHaveCount(1);
});

test("varukorgen säger hur skon sitter, men bara på den som har mätt", async ({ page }) => {
  const lagg = async () => {
    await page.goto("/sv/skor/sneakers/omvag");
    await page.getByRole("radio", { name: /^42/ }).first().click();
    await page.getByRole("button", { name: /Lägg 42/ }).first().click();
    await expect(page.getByRole("dialog").getByText("Omväg, 42")).toBeVisible();
  };
  await lagg();
  await expect(page.getByRole("dialog").getByText(/mm framför tån/)).toHaveCount(0);
  await page.evaluate((k) => localStorage.setItem("kardua.kund.v1", JSON.stringify({ hylla: [], svep: [], stad: null, ...k })), fotter);
  await page.goto("/sv/varukorg");
  await expect(page.locator("main").getByText("42 sitter. 13 mm framför tån på höger fot.")).toBeVisible();
});

test("startsidan säger ingen storlek på korten förrän man har mätt", async ({ page }) => {
  await page.goto("/sv");
  const kort = page.locator("main").getByRole("article").filter({ hasText: "Omväg" });
  await kort.scrollIntoViewIfNeeded();
  await expect(kort).not.toContainText("sitter");
  await page.evaluate((k) => localStorage.setItem("kardua.kund.v1", JSON.stringify({ hylla: [], svep: [], stad: null, ...k })), fotter);
  await page.reload();
  await expect(kort).toContainText("42 sitter");
});

test("skorna på hyllan står i bild från början", async ({ page }) => {
  await page.goto("/sv/skohyllan");
  const vidd = page.viewportSize()!.width;
  for (const namn of ["Bruna sneakers", "Vita sneakers", "Vandringskängor"]) {
    await expect(async () => {
      const b = (await page.getByRole("button", { name: namn, exact: true }).boundingBox())!;
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.x + b.width).toBeLessThanOrEqual(vidd);
    }).toPass({ timeout: 4000 });
  }
});

test("den som har mätt får se sina mått i stället för att börja om", async ({ page }) => {
  await med(page, fotter);
  await page.goto("/sv/fotpasset");
  await expect(page.locator("main").getByRole("link", { name: "Se dina mått" })).toBeVisible();
});

/* En långsam telefon: sidan syns, men skripten har inte hunnit fram än. */
const langsam = async (page: Page, vag: string, gor: () => Promise<void>) => {
  let slapp!: () => void;
  const vanta = new Promise<void>((r) => { slapp = r; });
  await page.route("**/_next/static/**/*.js*", async (r) => { await vanta; await r.continue(); });
  await page.goto(vag, { waitUntil: "commit" });
  await gor();
  slapp();
};

test("ett foto som väljs innan sidan har vaknat kommer med", async ({ page }) => {
  await langsam(page, "/sv/studion", async () => {
    await expect(page.locator("#stall canvas")).toBeVisible();
    await page.locator('#stall input[type="file"]').first().setInputFiles("../../docs/bilder/" + (await import("node:fs")).readdirSync("../../docs/bilder").find((f) => /\.(png|jpe?g|webp)$/.test(f))!);
  });
  await expect(page.locator("#stall img").first()).toHaveAttribute("src", /^(blob|data):/, { timeout: 12_000 });
});

test("en fråga som skrivs innan sidan har vaknat går att skicka", async ({ page }) => {
  const falt = page.locator("main textarea").first();
  await langsam(page, "/sv/fraga", async () => { await falt.fill("kängor som klarar slask"); });
  const knapp = page.locator("main").getByRole("button", { name: "Fråga", exact: true }).first();
  await expect(knapp).toBeEnabled({ timeout: 12_000 });
  await expect(falt).toHaveValue("kängor som klarar slask");
  await knapp.click();
  await expect(page.locator("main").getByRole("article").first()).toBeVisible();
});

test("det som står i adressen gäller både vid omladdning och när man klickar sig fram", async ({ page }) => {
  await page.goto("/sv/skor?kategori=kangor");
  await expect(page.locator("main").getByRole("article")).toHaveCount(4);
  await page.goto("/sv");
  await snabbsok(page);
  await page.keyboard.type("svarta sneakers");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/sv\/skor\?q=/);
  await expect(page.locator("#butiksok")).toHaveValue("svarta sneakers");
  await page.goBack();
  await expect(page).toHaveURL(/\/sv$/);
});

test("en sko utan foto står i sin kartong på hyllan", async ({ page }) => {
  await med(page, { hylla: [{ id: "a", handle: null, namn: "Gamla löparskor", bild: null, form: null, eu: 42, pris: null, material: "textil", vader: ["torrt"], underlag: ["gata"], burna: [], forut: 9, vardad: null, paVag: false, tillagd: "2026-10-01", svar: null }] });
  await page.goto("/sv/skohyllan");
  const bild = page.getByRole("button", { name: "Gamla löparskor" }).locator("img");
  await expect(bild).toHaveAttribute("src", /kartong-fri/);
  await expect.poll(() => bild.evaluate((b: HTMLImageElement) => b.naturalWidth)).toBeGreaterThan(100);
});

test("ett tryck innan sidan har vaknat räknas, en gång", async ({ page }) => {
  let slapp = () => {};
  const vakna = new Promise<void>((r) => { slapp = r; });
  await page.route("**/_next/static/chunks/**/*.js", async (r) => { await vakna; await r.continue(); });
  await page.route("**/_next/static/chunks/*.js", async (r) => { await vakna; await r.continue(); });
  await page.goto("/sv/skorontgen", { waitUntil: "commit" });
  const tre = page.getByRole("radio", { name: "I 3D" });
  await tre.click();
  await tre.click();
  expect(await page.evaluate(() => window.kardua_tidiga?.length)).toBe(1);
  await expect(tre).toHaveAttribute("aria-checked", "false");
  slapp();
  await expect(tre).toHaveAttribute("aria-checked", "true");
  /* React lyssnar nu själv. Hade listan fortsatt växa skulle nästa tryck ha räknats två gånger. */
  await page.getByRole("radio", { name: "Från sidan" }).click();
  await expect(tre).toHaveAttribute("aria-checked", "false");
  expect(await page.evaluate(() => window.kardua_tidiga?.length)).toBe(0);
});

test("ett tryck som React kastar medan sidan vaknar görs om tills det kommer fram, en gång", async ({ page }) => {
  await page.setContent(`<script>${tidigaTryck}</script><button type="button" id="k">Sök</button>`);
  const antal = await page.evaluate(async () => {
    let vaken = false;
    let antal = 0;
    /* Så här gör React: det lyssnar på dokumentet och stoppar trycket så länge sidan inte är klar. */
    Object.assign(document, { __reactContainer$prov: {} });
    document.addEventListener("click", (e) => { if (!vaken) e.stopPropagation(); }, true);
    const knapp = document.querySelector<HTMLButtonElement>("#k")!;
    knapp.addEventListener("click", () => antal++);
    const vanta = (ms: number) => new Promise((r) => setTimeout(r, ms));
    knapp.click();
    await vanta(350);
    const fore = antal;
    vaken = true;
    await vanta(500);
    const efter = antal;
    knapp.click();
    await vanta(300);
    return [fore, efter, antal, window.kardua_tidiga!.length];
  });
  expect(antal).toEqual([0, 1, 2, 0]);
});

/* Står det något i adressen byggs sidan om en gång när den vaknar. Trycket får inte försvinna med den gamla knappen. */
test("ett tidigt tryck överlever att sidan byggs om efter adressen", async ({ page }) => {
  let slapp = () => {};
  const vakna = new Promise<void>((r) => { slapp = r; });
  await page.route(/_next\/static\/chunks\/.*\.js/, async (r) => { await vakna; await r.continue(); });
  await page.goto("/sv/skorontgen?sko=vals", { waitUntil: "commit" });
  const tre = page.getByRole("radio", { name: "I 3D" });
  await tre.click();
  slapp();
  await expect(page.getByRole("radio", { name: "Vals" })).toHaveAttribute("aria-checked", "true");
  await expect(tre).toHaveAttribute("aria-checked", "true");
  await expect.poll(() => page.evaluate(() => window.kardua_tidiga?.length)).toBe(0);
});

test("ett tryck räknas även om knappen byts ut medan musknappen är nere", async ({ page }) => {
  await page.setContent(`<script>${tidigaTryck}</script><button type="button">I 3D</button>`);
  await page.evaluate(() => {
    Object.assign(document, { __reactContainer$prov: {} });
    const nytt = () => { const k = document.createElement("button"); k.type = "button"; k.textContent = "I 3D"; k.addEventListener("click", () => { document.title = `${document.title}x`; }); document.querySelector("button")!.replaceWith(k); };
    addEventListener("byt", nytt);
  });
  await page.getByRole("button", { name: "I 3D" }).hover();
  await page.mouse.down();
  await page.evaluate(() => dispatchEvent(new Event("byt")));
  await page.mouse.up();
  await expect(page).toHaveTitle("x");
  /* Ett vanligt tryck efteråt räknas också en gång. */
  await page.getByRole("button", { name: "I 3D" }).click();
  await page.waitForTimeout(300);
  await expect(page).toHaveTitle("xx");
});

test("ett tryck räknas även om knappen eller länken flyttar sig medan musknappen är nere", async ({ page }) => {
  await page.setContent(`<script>${tidigaTryck}</script><p id="text">Text</p><button type="button">Lägg till</button> <a href="#dit">Läs</a>`);
  const utfall = await page.evaluate(() => {
    Object.assign(document, { __reactContainer$prov: {} });
    const w = window as unknown as { antal: number; hoppa: (h: number) => void };
    w.antal = 0; w.hoppa = (h) => { document.querySelector<HTMLElement>("#text")!.style.marginTop = `${h}px`; };
    document.querySelector("button")!.addEventListener("click", () => w.antal++);
    return typeof w.hoppa;
  });
  expect(utfall).toBe("function");
  const antal = () => page.evaluate(() => (window as unknown as { antal: number }).antal);
  const hoppa = (h: number) => page.evaluate((x) => (window as unknown as { hoppa: (h: number) => void }).hoppa(x), h);
  const knapp = page.getByRole("button"), lank = page.getByRole("link");
  await knapp.hover(); await page.mouse.down(); await hoppa(200); await page.mouse.up();
  await expect.poll(antal).toBe(1);
  /* Den som drar undan musen har ångrat sig. Då händer inget. */
  await knapp.hover(); await page.mouse.down(); await page.mouse.move(5, 5); await page.mouse.up();
  await page.waitForTimeout(300);
  expect(await antal()).toBe(1);
  await lank.hover(); await page.mouse.down(); await hoppa(0); await page.mouse.up();
  await expect.poll(() => page.evaluate(() => location.hash)).toBe("#dit");
});

/* Det kunden har sparat kommer fram först när sidan vaknar. Knappen får inte flytta sig då, för då missar man den. */
for (const [vag, knapp, klart, sparat] of [
  ["skohyllan", "Lägg till skor", "Hylla med 1 par skor", { hylla: [{ id: "a", handle: "trapp", namn: "Trapp", bild: "/bilder/trapp-fri.webp", form: "hog", eu: 42, pris: 1800, material: "lader", vader: ["regn"], underlag: ["gata"], burna: [], vardad: null, paVag: false, tillagd: "2026-11-01" }] }],
  ["skor", "Filter", "Gillade", { ...fotter, svep: [{ handle: "torg", ja: true }] }],
] as const) {
  test(`${knapp} står still medan sidan vaknar`, async ({ page, browser }, { project }) => {
    const plats = async (p: Page) => { const r = (await p.getByRole("main").getByRole("button", { name: knapp, exact: true }).first().boundingBox())!; return [Math.round(r.x), Math.round(r.y)]; };
    /* Utan skript står sidan kvar som den kom från servern. Så ser den ut tills den har vaknat. */
    const { baseURL, viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = project.use;
    const sovande = await browser.newContext({ baseURL, viewport, userAgent, deviceScaleFactor, isMobile, hasTouch, locale: "sv-SE", javaScriptEnabled: false });
    const fran = await sovande.newPage();
    await fran.goto(`/sv/${vag}`);
    const fore = await plats(fran);
    await sovande.close();
    await med(page, sparat);
    await page.goto(`/sv/${vag}`);
    await expect(page.getByRole("main").getByLabel(klart).or(page.getByRole("main").getByRole("button", { name: klart })).first()).toBeVisible();
    expect(await plats(page)).toEqual(fore);
  });
}

/* Skoväljaren visar skons namn. Den nya knappen heter därför något annat än den man tryckte ner, men har samma id. */
test("ett tryck räknas även om knappen byts ut och får ett nytt namn medan musknappen är nere", async ({ page }) => {
  await page.setContent(`<script>${tidigaTryck}</script><button type="button" id="sko-a">Omväg</button>`);
  await page.evaluate(() => {
    Object.assign(document, { __reactContainer$prov: {} });
    addEventListener("byt", () => { const k = document.createElement("button"); k.type = "button"; k.id = "sko-a"; k.textContent = "Premiär"; k.addEventListener("click", () => { document.title = `${document.title}x`; }); document.querySelector("button")!.replaceWith(k); });
  });
  await page.locator("#sko-a").hover();
  await page.mouse.down();
  await page.evaluate(() => dispatchEvent(new Event("byt")));
  await page.mouse.up();
  await expect(page).toHaveTitle("x");
});

test("menyn går att läsa när sidan laddas om längre ner", async ({ page }) => {
  await page.goto("/sv");
  await page.evaluate(() => scrollTo(0, 1400));
  await page.waitForTimeout(300);
  await page.reload();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(24);
  await expect(page.locator("header").first()).not.toHaveAttribute("data-topp", /.*/);
});

test("text som skrivs innan sidan har vaknat finns kvar när sidan byggs om efter adressen", async ({ page }) => {
  const mejl = page.getByLabel("Mejladress");
  await langsam(page, "/sv/angra?order=%231002", async () => { await mejl.fill("alva@exempel.invalid"); });
  await expect(page.getByLabel("Ordernummer")).toHaveValue("#1002");
  await expect(mejl).toHaveValue("alva@exempel.invalid");
  await expect(mejl).toBeFocused();
});

/* React raderade det vid första ändringen, så den som mätte på en långsam telefon fick skriva om. */
test("måttet som skrivs innan sidan har vaknat räknas, och trycket på Nästa också", async ({ page }) => {
  await langsam(page, "/sv/fotpasset", async () => {
    await page.getByLabel(/Vänster fot/).fill("264");
    await page.getByRole("button", { name: "Nästa" }).click();
  });
  const hoger = page.getByLabel(/Höger fot/);
  await expect(hoger).toBeVisible({ timeout: 12_000 });
  /* Nästa fråga har samma plats på sidan. Den får inte fyllas i med förra svaret. */
  await page.waitForTimeout(500);
  await expect(hoger).toHaveValue("");
  await hoger.fill("262");
  await page.getByRole("button", { name: "Nästa" }).click();
  await page.getByRole("button", { name: "Spara fotpasset" }).click();
  await expect(page.getByText("264 mm", { exact: true }).first()).toBeVisible();
});

/* React märker fältet en stund innan det lyssnar. I Safari är den stunden så lång att kunden hinner skriva då. */
test("måttet som skrivs just när sidan vaknar räknas", async ({ page }) => {
  await page.addInitScript(() => {
    const m = new MessageChannel();
    m.port1.onmessage = () => {
      const f = document.querySelector<HTMLInputElement>("#fotmatt");
      if (!f || !Object.keys(f).some((n) => n.startsWith("__reactProps"))) return m.port2.postMessage(0);
      f.focus();
      document.execCommand("insertText", false, "264");
      document.documentElement.dataset.skrev = "ja";
    };
    m.port2.postMessage(0);
  });
  await page.goto("/sv/fotpasset");
  await expect(page.locator("html")).toHaveAttribute("data-skrev", "ja");
  await page.getByRole("button", { name: "Nästa" }).click();
  await expect(page.getByLabel(/Höger fot/)).toBeVisible();
  await expect(page.getByLabel(/Höger fot/)).toHaveValue("");
});

test("ett val i en lista som görs innan sidan har vaknat gäller", async ({ page }) => {
  const ordning = page.getByLabel("Ordning");
  await langsam(page, "/sv/skor", async () => { await ordning.selectOption({ index: 2 }); });
  const vald = await ordning.inputValue();
  await expect(page).toHaveURL(new RegExp(`=${vald}`), { timeout: 12_000 });
  await page.waitForTimeout(400);
  await expect(ordning).toHaveValue(vald);
});

test("går inloggningen fel syns beskedet direkt", async ({ page }) => {
  await page.goto("/sv/konto?fel=nat");
  await expect(page.locator("main").getByRole("alert").first()).toBeInViewport();
});

test("ett tidigt tryck på skoväljaren kommer fram, fast skon i adressen hämtas först och knappen byter namn", async ({ page }) => {
  await langsam(page, "/sv/jamfor?a=premiar&b=stig", async () => { await page.locator("#sko-a").click(); });
  await expect(page.getByRole("dialog").getByRole("searchbox")).toBeVisible({ timeout: 12_000 });
  await expect(page.locator("#sko-a")).toContainText("Premiär");
  await expect.poll(() => page.evaluate(() => window.kardua_tidiga?.length)).toBe(0);
});

/* Skickar webbläsaren formuläret själv hamnar mejladressen i adressfältet och i serverns logg. */
test("ett formulär som skickas innan sidan har vaknat väntar, och inget hamnar i adressen", async ({ page }) => {
  const mejl = `tidig-${Date.now()}@exempel.invalid`;
  await langsam(page, "/sv/angra?order=%231002", async () => {
    await page.getByLabel("Mejladress").fill(mejl);
    await page.getByRole("button", { name: "Bekräfta att jag ångrar köpet" }).click();
    await page.waitForTimeout(300);
    expect(page.url()).not.toContain("exempel.invalid");
  });
  /* Utan mejltjänst säger sidan att det är stängt. Med svaret vet vi att formuläret kom fram, med allt ifyllt. */
  await expect(page.locator("main").getByRole("alert").or(page.getByRole("heading", { name: "Du har ångrat köpet." })).first()).toBeVisible({ timeout: 15_000 });
  expect(page.url()).not.toContain("exempel.invalid");
});

/* Sidan byggs om efter adressen, och texten läggs tillbaka ett ögonblick senare. Däremellan får inget skickas. */
test("ett väntande formulär skickas aldrig innan texten är tillbaka", async ({ page }) => {
  await page.addInitScript(() => {
    /* Det som ska ske strax får vänta en halv sekund, som på en överbelastad telefon. */
    const vanlig = window.setTimeout.bind(window);
    window.setTimeout = ((f: () => void, ms?: number, ...a: unknown[]) => vanlig(f, ms === undefined ? 500 : ms, ...a)) as typeof window.setTimeout;
  });
  await langsam(page, "/sv/angra?order=%231002", async () => {
    await page.getByLabel("Mejladress").fill("vantar@exempel.invalid");
    await page.getByRole("button", { name: "Bekräfta att jag ångrar köpet" }).click();
  });
  await expect(page.locator("main form [role=alert]").or(page.getByRole("heading", { name: "Du har ångrat köpet." })).first()).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("Skriv en mejladress")).toHaveCount(0);
});

test("en sökning som skickas innan sidan har vaknat kommer fram", async ({ page }) => {
  test.skip(page.viewportSize()!.width < 900, "Sökfältet i butiken visas på datorn.");
  for (const vag of ["/sv/skor?sitter=0", "/sv/skor"]) {
    await langsam(page, vag, async () => { await page.locator("#butiksok").fill("svarta"); await page.keyboard.press("Enter"); });
    await expect(page).toHaveURL(/q=svarta/, { timeout: 15_000 });
    await expect(page.locator("#butiksok")).toHaveValue("svarta");
    await page.unrouteAll({ behavior: "ignoreErrors" });
  }
});
