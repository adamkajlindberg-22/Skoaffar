import { expect, test } from "@playwright/test";

/* Den minsta telefonen, och telefoner på bredden. Sidan får aldrig gå att skrolla i sidled. */
const sidor = ["", "skor", "skor/kangor", "skor/sneakers/omvag", "skor/ballerinor/torg", "verktyg", "fotpasset", "skorontgen", "matcha", "hjalp-mig-valja", "hjalp-mig-valja?for=regn", "hjalp-mig-valja?for=hemma&storlek=40", "hjalp-mig-valja?for=skog&storlek=44&max=nej", "studion", "fraga", "svep", "jamfor", "skohyllan", "dagens-skor", "skovard", "snorningen", "packa", "provrundan", "varukorg", "konto", "kundservice", "frakt-och-retur", "guider", "om-oss"];
const engelska = ["", "shoes", "shoes/sneakers/omvag", "tools", "foot-passport", "shoe-xray", "help-me-choose", "help-me-choose?for=kontor&till=rod&storlek=nej&max=1000", "studio", "ask", "compare", "shelf", "todays-shoes", "shoe-care", "lacing", "pack", "home-fitting", "cart"];

test.use({ contextOptions: { reducedMotion: "reduce" } });
test.skip(({ isMobile }) => isMobile, "samma mått i båda");

for (const [bredd, hojd] of [[320, 640], [667, 375], [844, 390]] as const) for (const [sprak, vagar] of [["sv", sidor], ["en", engelska]] as const) {
  test(`${sprak} ryms i ${bredd} × ${hojd}`, async ({ page }) => {
    /* Upp till 29 sidor i ett test. */
    test.setTimeout(60_000);
    await page.setViewportSize({ width: bredd, height: hojd });
    /* Bara måtten provas, så bilderna behöver inte hämtas. */
    await page.route(/_next\/image|\.(mp4|webm|glb)(\?|$)/, (r) => r.abort());
    const breda: string[] = [];
    for (const vag of vagar) {
      await page.goto(`/${sprak}/${vag}`.replace(/\/$/, ""), { waitUntil: "load" });
      await page.waitForTimeout(150);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (over > 0) breda.push(`${vag || "start"} +${over}`);
    }
    expect(breda).toEqual([]);
  });
}

for (const [bredd, hojd] of [[667, 375], [844, 390], [932, 430]] as const) {
  test(`första knappen syns ovanför menyraden i ${bredd} × ${hojd}`, async ({ page }) => {
    await page.setViewportSize({ width: bredd, height: hojd });
    for (const [vag, namn] of [["", "Hjälp mig välja"], ["/fotpasset", "Börja mäta"], ["/studion", "Ställ dit skon"], ["/svep", "Svep själv"]] as const) {
      await page.goto(`/sv${vag}`);
      const knapp = page.getByRole("main").getByRole("link", { name: namn }).or(page.getByRole("main").getByRole("button", { name: namn })).first();
      await expect(knapp).toBeVisible();
      const ruta = (await knapp.boundingBox())!;
      /* Det som ligger överst mitt på knappen ska vara knappen, inte menyn eller menyraden. */
      const traff = await page.evaluate(([x, y, b, h]) => [[x! + b! / 2, y! + 3], [x! + b! / 2, y! + h! - 3]].every(([px, py]) => { const e = document.elementFromPoint(px!, py!); return !!e?.closest("main") && !!e.closest("a, button"); }), [ruta.x, ruta.y, ruta.width, ruta.height]);
      expect(traff, `${vag || "start"} ${JSON.stringify(ruta)}`).toBe(true);
    }
  });
}
