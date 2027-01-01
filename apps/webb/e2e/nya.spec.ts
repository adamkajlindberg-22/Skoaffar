import { expect, test, type Page } from "@playwright/test";

/* Snörningen, Packa, Laga, På golvet, måttbladet och sökningen bland verktygen. */

const matt = { personer: [{ id: "a", namn: "Maja", par: { vanster: { langd: 264, fel: 2, bredd: 98 }, hoger: { langd: 267, fel: 2, bredd: 99 }, metod: "linjal" }, uppdaterad: "2026-12-20T10:00:00Z" }], aktiv: "a", hylla: [], svep: [], stad: null };
const somKund = (page: Page) => page.addInitScript((k) => { if (!localStorage.getItem("kardua.kund.v1")) localStorage.setItem("kardua.kund.v1", k); }, JSON.stringify(matt));
/** Hur många punkter på snörets duk som är målade. */
const malat = (page: Page) => page.evaluate(() => [...document.querySelectorAll<HTMLCanvasElement>("main canvas")].reduce((n, c) => { const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data; let k = 0; for (let i = 3; i < d.length; i += 64) if (d[i]) k++; return n + k; }, 0));

test("Snörningen byter bild och steg efter var det känns", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/sv/snorningen?var=vrist");
  await expect(page.getByRole("radio", { name: "Trycker på vristen" })).toBeChecked();
  await page.getByRole("radio", { name: "Hälen glider" }).click();
  await expect(page.getByRole("heading", { name: "Hällåset" })).toBeVisible();
  await expect.poll(() => malat(page)).toBeGreaterThan(1000);
  await page.getByRole("listitem").filter({ has: page.locator("[aria-current], button") }).nth(1).getByRole("button").click();
  await expect(page.locator('[aria-current="step"]')).toHaveCount(1);
});

test("Packa tar så få par som möjligt och säger vad som saknas", async ({ page }) => {
  await page.goto("/sv/packa");
  await expect(page.getByRole("heading", { level: 2 }).first()).toContainText(/Ta .+\./);
  await page.getByRole("radio", { name: "En natt" }).click();
  const par = await page.getByRole("heading", { level: 2 }).first().innerText();
  expect(par).toMatch(/Ett par räcker|Två par räcker/);
  for (const n of ["Torrt", "Minusgrader", "Gata"]) await page.getByRole("button", { name: n, exact: true }).click();
  await expect(page.getByText("Välj väder eller underlag")).toBeVisible();
});

test("Packa säger aldrig att paret räcker när något fattas", async ({ page }) => {
  const ett = {"id": "b", "handle": "omvag", "namn": "Omväg", "bild": "/bilder/omvag-fri.webp", "form": "lag", "eu": 42, "pris": 1799, "material": "lader", "vader": ["torrt", "varme"], "underlag": ["gata"], "burna": ["2026-12-20", "2026-12-23", "2026-12-26"], "forut": 41, "vardad": null, "paVag": false, "tillagd": "2026-10-01", "svar": null};
  await page.addInitScript((k) => localStorage.setItem("kardua.kund.v1", k), JSON.stringify({ ...matt, hylla: [ett] }));
  await page.goto("/sv/packa");
  const rubrik = page.getByRole("heading", { level: 2 }).first();
  for (const n of ["Minusgrader", "Snö", "Torrt", "Regn"]) {
    const knapp = page.getByRole("button", { name: n, exact: true });
    if (await knapp.getAttribute("aria-pressed") !== "true") await knapp.click();
  }
  await expect(rubrik).toContainText("Det räcker inte för");
  await expect(rubrik).not.toContainText("räcker.");
  await expect(page.getByText(/^Inget på hyllan klarar/).first()).toBeVisible();
});

test("Laga öppnas från Verktyg och ger ett ärligt svar", async ({ page }) => {
  await page.goto("/sv/verktyg");
  await page.getByRole("link", { name: /^Laga/ }).click();
  await expect(page).toHaveURL(/visa=laga/);
  const laga = page.locator("#laga");
  await expect(laga).toBeInViewport();
  await laga.getByRole("button", { name: "Utanpå" }).click();
  await laga.getByRole("button", { name: /spruck|sprick/i }).click();
  await expect(laga.getByRole("heading", { name: "Det går inte att laga helt." })).toBeVisible();
  /* Hål i en gummistövel lagar man själv, och en vit hinna leder till guiden för gummi. */
  await laga.getByRole("button", { name: "Hål i gummistöveln" }).click();
  await expect(laga.getByRole("heading", { name: "Det klarar du själv." })).toBeVisible();
  await laga.getByRole("button", { name: "Vit hinna på gummit" }).click();
  await laga.getByRole("button", { name: "Skölj av i tre steg" }).click();
  await expect(page.getByRole("heading", { name: "Skölj av leran." })).toBeInViewport();
});

test("På golvet: datorn visar en kod med storleken i", async ({ page, isMobile }) => {
  test.skip(isMobile, "Gäller datorn.");
  await somKund(page);
  await page.goto("/sv/skor/sneakers/omvag");
  await page.getByRole("button", { name: "Se den på ditt golv" }).first().click();
  const ruta = page.getByRole("dialog");
  await expect(ruta.getByRole("img", { name: "Kod som öppnar Omväg i mobilen" })).toBeVisible();
  await expect(ruta.getByText("Omväg i storlek 42 är 29,4 cm lång.")).toBeVisible();
  await ruta.getByRole("radio", { name: "43" }).click();
  await expect(ruta.getByText(/Omväg i storlek 43 är 30,\d cm lång/)).toBeVisible();
});

test("På golvet: iPhone får en fil i skons riktiga längd", async ({ page, isMobile }) => {
  test.skip(!isMobile, "Gäller telefonen.");
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "userAgent", { value: "Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Mobile/15E148 Safari/604.1" });
    const o = DOMTokenList.prototype.supports;
    DOMTokenList.prototype.supports = function (x) { return x === "ar" || o.call(this, x); };
  });
  await page.goto("/sv/skor/sneakers/omvag?golv=43");
  const lank = page.getByRole("dialog").getByRole("link", { name: "Öppna kameran" });
  await expect(lank).toBeVisible({ timeout: 15_000 });
  await expect(lank).toHaveAttribute("rel", "ar");
  /* Skons mått står i klartext i filen, i meter. */
  const { typ, storst } = await lank.evaluate(async (a: HTMLAnchorElement) => {
    const b = await (await fetch(a.href)).blob();
    const text = await b.slice(0, 40_000_000).text();
    const x = [...text.matchAll(/point3f\[\] points = \[([^\]]+)\]/g)].flatMap((m) => [...m[1]!.matchAll(/\(([-\d.e]+),/g)].map((n) => Number(n[1])));
    return { typ: b.type, storst: x.reduce((s, v) => Math.max(s, v), -9) - x.reduce((s, v) => Math.min(s, v), 9) };
  });
  expect(typ).toBe("model/vnd.usdz+zip");
  expect(storst).toBeGreaterThan(0.295);
  expect(storst).toBeLessThan(0.306);
});

test("Fotpasset räknar från innersulan, och måttbladet går att hämta", async ({ page, request }) => {
  for (const sprak of ["sv", "en"]) {
    const blad = await request.get(`/matt/mattblad-${sprak}.pdf`);
    expect(blad.status()).toBe(200);
    expect(blad.headers()["content-type"]).toContain("pdf");
  }
  await page.goto("/sv/fotpasset");
  await page.getByRole("button", { name: "Jag har en sko som sitter bra" }).first().click();
  const marke = page.getByLabel("Vilken sko", { exact: false }).first();
  if (await marke.locator("option").count()) await marke.selectOption({ index: 0 });
  await page.getByLabel("Innersulans längd i millimeter", { exact: false }).fill("90");
  await page.getByRole("button", { name: /Räkna|Klar|Nästa/ }).first().click();
  await expect(page.locator("#innertext")).toContainText("mellan 200 och 330");
  await page.getByLabel("Innersulans längd i millimeter", { exact: false }).fill("278");
  await expect(page.getByText("Räknat från innersulan, ±4 mm.")).toBeVisible();
});

test("Storleken visas även i UK och US, och snöret föreslås bara när det hjälper", async ({ page }) => {
  await somKund(page);
  await page.goto("/sv/skor/sneakers/omvag");
  await expect(page.getByText("EU 42 är ungefär UK 8, US herr 9 och US dam 10,5.")).toBeVisible();
  const om = page.getByRole("main").getByRole("link", { name: "Se hur" });
  await expect(om).toHaveCount(0);
  await page.getByRole("radio", { name: "43" }).click();
  await expect(om).toHaveAttribute("href", /snorningen\?var=halen/);
  await page.getByRole("radio", { name: "44" }).click();
  await expect(om, "en sko som glappar har fel storlek").toHaveCount(0);
});

test("Fråga pekar på Snörningen när hälen glider", async ({ page }) => {
  await page.goto("/sv/fraga");
  await page.locator("main textarea, main input[type=text]").first().fill("Hälen glider i mina sneakers");
  await page.getByRole("button", { name: "Fråga", exact: true }).click();
  await expect(page.locator("main article").getByRole("link", { name: "Snörningen" })).toBeVisible({ timeout: 10_000 });
});

test("en trasig sparad lista fäller inte sidan", async ({ page }) => {
  await page.addInitScript((k) => localStorage.setItem("kardua.kund.v1", k), JSON.stringify({ ...matt, svep: {}, hylla: "x" }));
  await page.goto("/sv/skor/sneakers/omvag");
  await expect(page.getByText("42 sitter.")).toBeVisible();
  await page.goto("/sv/skohyllan");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("sökningen hittar verktygen på det man känner", async ({ page }) => {
  await page.goto("/sv");
  await page.getByRole("button", { name: "Sök" }).first().click();
  for (const [ord, namn] of [["hälen glider", "Snörningen"], ["skomakare", "Laga"], ["måttblad", "Fotpasset"], ["resa", "Packa"]]) {
    await page.locator("#sok").fill(ord!);
    await expect(page.getByRole("dialog").getByRole("link", { name: namn })).toBeVisible();
  }
  await page.locator("#sok").fill("hälen glider");
  await page.getByRole("dialog").getByRole("link", { name: "Snörningen" }).click();
  await expect(page).toHaveURL(/snorningen/);
});

test("snörningen: snöret väntar tills skon syns", async ({ page }) => {
  let slapp = () => {};
  const vanta = new Promise<void>((k) => { slapp = k; });
  await page.route(/snorning\.webp/, async (r) => { await vanta; await r.continue(); });
  await page.goto("/sv/snorningen", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("radio", { name: "Hälen glider" })).toBeChecked();
  await expect(page.locator("canvas")).toHaveCount(0);
  slapp();
  await expect(page.locator("canvas")).toHaveCount(2);
});
