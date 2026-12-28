import { expect, test } from "@playwright/test";
import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

/* Ett brett foto i en hög ruta beskärs. Räknar sizes på rutans bredd i stället för fotots blir det mjukt, och det syns först på en riktig skärm. */
const mapp = fileURLToPath(new URL("../public/bilder/", import.meta.url));
const vagar = ["", "/skor", "/skor/sneakers/omvag", "/verktyg", "/matcha", "/studion", "/jamfor", "/skovard", "/guider", "/hjalp-mig-valja", "/hjalp-mig-valja?for=kontor&till=marin", "/hjalp-mig-valja?for=kontor&till=marin&storlek=42&max=nej"];

test.use({ contextOptions: { reducedMotion: "reduce" } });
test.skip(({ isMobile }) => isMobile, "samma skärmar i båda");

for (const [namn, width, height, deviceScaleFactor] of [["dator", 1440, 900, 2], ["surfplatta", 820, 1180, 2], ["telefon", 390, 844, 3]] as const) {
  test(`fotona hämtas stora nog: ${namn}`, async ({ browser, baseURL }) => {
    test.setTimeout(60_000);
    const matt = Object.fromEntries(await Promise.all(readdirSync(mapp).filter((f) => f.endsWith(".webp")).map(async (f) => { const m = await sharp(mapp + f).metadata(); return [f, [m.width, m.height]]; }))) as Record<string, number[]>;
    const c = await browser.newContext({ viewport: { width, height }, deviceScaleFactor, reducedMotion: "reduce" });
    /* Bara valet av storlek provas, så servern behöver inte räkna om något. */
    await c.route(/_next\/image/, (r) => r.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="9"/>' }));
    await c.route(/\.(mp4|webm|glb)(\?|$)/, (r) => r.abort());
    const p = await c.newPage(), mjuka = new Set<string>();
    for (const vag of vagar) {
      await p.goto(`${baseURL}/sv${vag}`);
      await p.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.8) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } });
      const funna = await p.evaluate((matt) => [...document.querySelectorAll("img")].flatMap((i) => {
        const fil = /bilder\/([\w-]+\.webp)/.exec(decodeURIComponent(i.currentSrc))?.[1], hamtad = Number(/[?&]w=(\d+)/.exec(i.currentSrc)?.[1]), m = fil && matt[fil];
        if (!m || !hamtad || i.clientWidth < 5) return [];
        const sida = m[0]! / m[1]!, passa = getComputedStyle(i).objectFit;
        const fyller = passa === "cover" ? Math.max(i.clientWidth, i.clientHeight * sida) : passa === "contain" ? Math.min(i.clientWidth, i.clientHeight * sida) : i.clientWidth;
        const behov = Math.min(m[0]!, fyller * devicePixelRatio);
        return hamtad < behov / 1.35 ? [`${fil} hämtar ${hamtad}, behöver ${Math.round(behov)}`] : [];
      }), matt);
      for (const f of funna) mjuka.add(`${vag || "/"} ${f}`);
    }
    await c.close();
    expect([...mjuka]).toEqual([]);
  });
}
