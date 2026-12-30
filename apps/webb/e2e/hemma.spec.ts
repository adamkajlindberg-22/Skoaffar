import { expect, test, type Page } from "@playwright/test";

/* När skorna har kommit, och när nästa par ska väljas: Provrundan, egna skor, delning och flytt till en annan enhet. */
const sko = (over = {}) => ({ id: "a", handle: "trapp", namn: "Trapp", bild: "/bilder/trapp-fri.webp", form: "hog", eu: 42, inre: 280, pris: 1800, material: "lader", vader: ["regn"], underlag: ["gata"], burna: [], forut: 9, vardad: null, paVag: false, tillagd: "2026-10-01", svar: "perfekt", ...over });
const fotter = { personer: [{ id: "p", namn: "Maja", par: { vanster: { langd: 264, fel: 1 }, hoger: { langd: 267, fel: 1 }, metod: "linjal" }, uppdaterad: "2026-12-20T10:00:00Z" }], aktiv: "p" };
const med = (page: Page, k: object) => page.addInitScript((v) => { if (!localStorage.getItem("kardua.kund.v1")) localStorage.setItem("kardua.kund.v1", JSON.stringify(v)); }, { personer: [], aktiv: null, hylla: [], svep: [], stad: null, ...k });
const kund = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("kardua.kund.v1") ?? "null"));
const svara = async (page: Page, ...svar: string[]) => { for (const s of svar) await page.getByRole("button", { name: s, exact: true }).click(); };
const BRA = "Nej, det känns bra";

test("Provrundan leder från hyllan till rätt storlek och sparar svaret", async ({ page }) => {
  await med(page, { ...fotter, hylla: [sko({ id: "ny", handle: "backe", namn: "Backe", eu: 42, svar: null, paVag: true })] });
  await page.goto("/sv/skohyllan");
  await page.getByRole("link", { name: "Prova dem hemma" }).click();
  await expect(page).toHaveURL(/provrundan\?sko=ny/);
  await expect(page.getByRole("button", { name: "Backe" })).toHaveAttribute("aria-pressed", "true");
  await svara(page, "Börja prova", "De tar i", BRA, BRA, "Den stannar");
  await expect(page.getByRole("heading", { name: "Byt till 43." })).toBeFocused();
  await expect(page.getByText(/43 är \d mm längre inuti än 42/)).toBeVisible();
  expect((await kund(page)).hylla[0]).toMatchObject({ svar: "for_liten", paVag: false });
  await page.getByRole("link", { name: "Till skon i 43" }).click();
  await expect(page).toHaveURL(/backe\?storlek=43/);
  await expect(page.getByRole("radio", { name: "43", exact: true })).toBeChecked();
});

test("Provrundan råder till snöret innan ett byte, och till något annat utan snören", async ({ page }) => {
  await page.goto("/sv/provrundan");
  await svara(page, "Börja prova", "Lagom med luft", BRA, BRA, "Den glider lite");
  await expect(page.getByRole("heading", { name: "Snöra om dem först." })).toBeVisible();
  await expect(page.getByRole("link", { name: "Visa hur" })).toHaveAttribute("href", /snorningen\?var=halen/);
  await svara(page, "Prova ett annat par", "Nej", "Börja prova", "Lagom med luft", "Ja, det trycker");
  await expect(page.getByRole("heading", { name: "Skär kanten in ovanpå foten?" })).toBeVisible();
  await page.getByRole("button", { name: "Förra frågan" }).click();
  await svara(page, "Ja, det trycker", BRA, "Den stannar");
  await expect(page.getByRole("link", { name: "Se skor med bred läst" })).toHaveAttribute("href", /last=bred/);
});

test("köprutan jämför med en sko man redan har, och delar storleken", async ({ page, isMobile, context }) => {
  await med(page, { ...fotter, hylla: [sko()] });
  await page.goto("/sv/skor/kangor/backe?storlek=43");
  await expect(page.getByText(/mm längre inuti än Trapp i 42, som sitter perfekt/)).toBeVisible();
  if (isMobile) return;
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.getByRole("button", { name: /^Dela/ }).click();
  await expect(page.getByRole("button", { name: /^Länken är kopierad/ })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/\/sv\/skor\/kangor\/backe\?delad=43$/);
});

test("en slutsåld storlek leder vidare", async ({ page }) => {
  await med(page, fotter);
  await page.goto("/sv/skor/kangor/backe?storlek=39");
  await expect(page.getByRole("button", { name: "39, slut" }).first()).toBeDisabled();
  await expect(page.getByRole("link", { name: "Se skor som finns i 39" })).toHaveAttribute("href", /storlek=39/);
  await page.getByRole("button", { name: /^Ta \d+, den sitter också/ }).click();
  await expect(page.getByRole("button", { name: /^Lägg \d+ i varukorgen/ }).first()).toBeEnabled();
});

test("mått och hylla flyttar till en annan enhet, och det som fanns där blir kvar", async ({ page, browser, baseURL }) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, "share", { value: undefined }); Object.defineProperty(navigator, "clipboard", { value: { writeText: (t: string) => { (window as unknown as { lank: string }).lank = t; return Promise.resolve(); } } }); });
  await med(page, { ...fotter, hylla: [sko()], svep: [{ handle: "omvag", ja: true }] });
  await page.goto("/sv/konto");
  await page.getByRole("button", { name: "Visa koden" }).click();
  await expect(page.getByRole("img", { name: /Kod som öppnar Kardua/ })).toBeVisible();
  await page.getByRole("button", { name: "Skicka som länk" }).click();
  const lank = await page.evaluate(() => (window as unknown as { lank: string }).lank);
  expect(lank.split("#")[0]).toBe(`${baseURL}/sv/konto`);

  const annan = await (await browser.newContext()).newPage();
  await med(annan, { hylla: [sko({ id: "b", namn: "Sommarskorna", handle: null })] });
  await annan.goto(lank);
  await expect(annan.getByText("1 fotpass, 1 par på hyllan och 1 gillad sko.")).toBeVisible();
  expect((await kund(annan)).personer).toHaveLength(0);
  await annan.getByRole("button", { name: "Spara här" }).click();
  await expect(annan.getByRole("heading", { name: "Nu finns det här också" })).toBeVisible();
  const k = await kund(annan);
  expect(k.personer[0].namn).toBe("Maja");
  expect(k.hylla.map((s: { namn: string }) => s.namn).sort()).toEqual(["Sommarskorna", "Trapp"]);
  expect(annan.url()).not.toContain("d=");
  await annan.goto("/sv/skor");
  await annan.goto("/sv/konto#flytt?d=1trasig");
  await expect(annan.getByRole("heading", { name: "Länken gick inte att läsa" })).toBeVisible();
  await annan.context().close();
});

test("sidfoten är kort överallt utom på startsidan", async ({ page }) => {
  const hojd = () => page.getByRole("contentinfo").evaluate((e) => e.getBoundingClientRect().height / innerHeight);
  await page.goto("/sv/dagens-skor");
  expect(await hojd()).toBeLessThan(1);
  await expect(page.getByRole("contentinfo").getByRole("img", { name: "Kardua" })).toHaveCount(0);
  await page.goto("/sv");
  await expect(page.getByRole("contentinfo").getByRole("img", { name: "Kardua" })).toHaveCount(1);
});

/* Fynd från kundgranskningen. Vart och ett var ett fel som en kund hade märkt. */
test("en bred fot får samma besked på kortet och på skosidan", async ({ page }) => {
  await med(page, { ...fotter, personer: [{ ...fotter.personer[0], par: { ...fotter.personer[0]!.par, vanster: { langd: 270, fel: 1, bredd: 110 }, hoger: { langd: 270, fel: 1, bredd: 110 } } }] });
  await page.goto("/sv/skor?sitter=0");
  await expect(page.getByRole("link", { name: /Omväg/ }).filter({ hasText: "smalare än foten" })).toBeVisible();
  await page.goto("/sv/skor/sneakers/omvag");
  await expect(page.getByText("42 är smalare än foten").first()).toBeVisible();
});

test("Jämför dömer aldrig en sko utan innermått", async ({ page }) => {
  await med(page, fotter);
  await page.goto("/sv/jamfor?a=trapp&b=omvag");
  await expect(page.getByRole("heading", { name: "Omväg sitter på dig." })).toBeVisible();
  await expect(page.getByText(/Innermåttet på Trapp saknas/)).toBeVisible();
});

test("butiken säger till när lästen saknas, och visar ett urval från en länk", async ({ page }) => {
  await page.goto(`/sv/skor?q=${encodeURIComponent("breda ballerinor")}`);
  await expect(page.getByText(/Ingen av dem har bred läst/)).toBeVisible();
  await page.goto("/sv/skor?urval=backe,kaj&sitter=0");
  await expect(page.getByText("2 skor.").first()).toBeVisible();
});

test("två som sveper får bara se skorna båda gillade, och kan ladda om på vägen", async ({ page }) => {
  await page.goto("/sv/svep");
  const svep = async (gillar: string[], laddaOm = false) => {
    const antal = Number((await page.locator("p[aria-live]").filter({ hasText: /\b1 av \d+/ }).innerText()).match(/av (\d+)/)![1]);
    for (let i = 0; i < antal; i++) {
      const rad = page.locator("p[aria-live]").filter({ hasText: `${i + 1} av ${antal}` });
      await expect(rad).toBeVisible();
      const namn = (await rad.locator("b").innerText()).trim();
      await page.getByRole("button", { name: gillar.includes(namn) ? "Gilla" : "Nästa", exact: true }).click();
      if (laddaOm && i === 3) { await expect(page.locator("p[aria-live]").filter({ hasText: `5 av ${antal}` })).toBeVisible(); await page.reload(); }
    }
  };
  await page.getByRole("button", { name: /två|ihop|tillsammans/i }).click();
  await svep(["Omväg", "Backe", "Vals"], true);
  await page.getByRole("button", { name: /min tur|redo|börja/i }).first().click();
  await svep(["Backe", "Trapp"]);
  await expect(page.getByRole("button", { name: /^Dela/ })).toBeVisible();
  await page.getByRole("link", { name: "Se dem i butiken" }).click();
  await expect(page).toHaveURL(/urval=backe/);
  await expect(page.getByText("1 sko.").first()).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("link", { name: "Se dem i butiken" })).toBeVisible();
});

test("Fotpassets nästa steg syns direkt, och går att backa från", async ({ page }) => {
  await page.goto("/sv/fotpasset");
  for (const steg of [2, 3]) {
    await page.locator("#fotmatt").fill("270");
    await page.getByRole("button", { name: "Nästa" }).click();
    await expect(page.getByText(`Steg ${steg} av 3`)).toBeInViewport();
  }
  await page.getByRole("button", { name: "Tillbaka" }).click();
  await expect(page.locator("#fotmatt")).toHaveValue(/27/);
});

test("skor man redan har klarar bara det väder man själv säger", async ({ page }) => {
  await page.goto("/sv/skohyllan");
  await page.getByRole("button", { name: "Lägg till skor" }).first().click();
  const ruta = page.getByRole("dialog");
  await ruta.getByRole("button", { name: "En annan sko" }).click();
  await ruta.getByLabel("Vad kallar du dem?").fill("Tygkängor");
  await ruta.getByRole("button", { name: /^Käng/ }).click();
  await ruta.getByRole("button", { name: "Ställ på hyllan" }).click();
  await expect(ruta.getByRole("alert")).toHaveText("Välj minst ett väder.");
  await ruta.getByRole("button", { name: "Torrt" }).click();
  await ruta.getByRole("button", { name: "Ställ på hyllan" }).click();
  await expect.poll(async () => (await kund(page))?.hylla?.[0]?.vader).toEqual(["torrt"]);
  expect((await kund(page)).hylla[0].underlag).not.toContain("sno");
});

test("i korgen byter man storlek och ångrar, och bakåt stänger den", async ({ page }) => {
  await med(page, fotter);
  await page.goto("/sv/skor/sneakers");
  await page.locator('main a[href$="/sneakers/omvag"]').first().click();
  await page.getByRole("radio", { name: "42", exact: true }).check({ force: true });
  await page.getByRole("button", { name: /Lägg 42 i varukorgen/ }).first().click();
  const korg = page.getByRole("dialog");
  await korg.getByLabel("Storlek på Omväg").selectOption("43");
  await expect(korg.getByRole("link", { name: "Omväg, 43" })).toBeVisible();
  await korg.getByRole("button", { name: "Ta bort Omväg" }).click();
  await expect(korg.getByText("Omväg, 43 togs bort.")).toBeVisible();
  await korg.getByRole("button", { name: "Ångra" }).click();
  await expect(korg.getByRole("link", { name: "Omväg, 43" })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

/* Datumen räknas i webbläsaren, så att testet stämmer vilken dag det än körs. */
const omDagar = (page: Page, n: number) => page.evaluate((antal) => {
  const d = new Date(); d.setDate(d.getDate() + antal);
  const tva = (x: number) => String(x).padStart(2, "0");
  return { iso: `${d.getFullYear()}-${tva(d.getMonth() + 1)}-${tva(d.getDate())}`, sagd: d.toLocaleDateString("sv-SE", { weekday: "long", day: "numeric", month: "long" }) };
}, n);

test("när skorna kommer visar hyllan sista dagen för öppet köp, och den går att lägga i kalendern", async ({ page }) => {
  await med(page, { hylla: [sko({ handle: "backe", namn: "Backe", forut: 0, svar: null, paVag: true })] });
  await page.goto("/sv/skohyllan");
  await expect(page.getByText(/Öppet köp till och med/)).toHaveCount(0);
  await page.getByRole("button", { name: "De har kommit" }).click();
  const sista = await omDagar(page, 30);
  await expect(page.getByText(`Öppet köp till och med ${sista.sagd}.`)).toBeVisible();
  const [fil] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Lägg dagen i kalendern" }).click()]);
  expect(fil.suggestedFilename()).toBe("kardua.ics");
  const text = await (await import("node:fs/promises")).readFile(await fil.path(), "utf8");
  expect(text).toContain(`DTSTART;VALUE=DATE:${sista.iso.replaceAll("-", "")}`);
  expect(text.replace(/\r\n /g, "")).toContain("/sv/frakt-och-retur");

  /* Kunden tryckte fyra dagar för sent. */
  await page.getByRole("button", { name: /^Ändra Backe/ }).click();
  await page.getByLabel("Dagen de kom hem").fill((await omDagar(page, -4)).iso);
  await page.getByRole("button", { name: "Spara", exact: true }).click();
  await expect(page.getByText(`Öppet köp till och med ${(await omDagar(page, 26)).sagd}.`)).toBeVisible();

  /* Burna skor går inte att lämna tillbaka på öppet köp. */
  await page.getByRole("button", { name: "Jag hade dem i dag" }).click();
  await expect(page.getByText(/Öppet köp till och med/)).toHaveCount(0);
});

test("rutan under skorna på startsidan lämnar inget tomrum på telefonen", async ({ page, isMobile }) => {
  test.skip(!isMobile, "bara på telefonen är raden två skor bred");
  await page.goto("/sv");
  const ruta = page.getByRole("link", { name: /Beskriv skon du letar efter/ });
  const [r, sista] = [await ruta.boundingBox(), await page.getByRole("main").getByRole("article").nth(7).boundingBox()];
  expect(Math.abs(r!.y - sista!.y)).toBeLessThan(4);
});
