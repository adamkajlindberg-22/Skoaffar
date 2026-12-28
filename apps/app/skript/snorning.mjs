/* Ritar snöret till Snörningen, ett genomskinligt lager för varje steg, med samma kod som sajten. Kör: npm run snorning. Kräver att rotens beroenden är installerade (vite, playwright, sharp). */
import { mkdir, readdir, rm, stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import sharp from "sharp";
import { createServer } from "vite";

const rot = fileURLToPath(new URL("../../../", import.meta.url));
const till = fileURLToPath(new URL("../assets/snorning/", import.meta.url));
/** Så mycket är fotot nedskalat i appen: 2480 punkter har blivit 1240. Snöret måste följa med. */
const SKALA = 0.5;

const server = await createServer({ configFile: false, root: rot, publicDir: false, logLevel: "error", server: { port: 3411 }, resolve: { alias: [{ find: "@kardua/passform", replacement: `${rot}paket/passform/src/index.ts` }] }, optimizeDeps: { noDiscovery: true } });
await server.listen();
const webb = await chromium.launch();
try {
  const sida = await webb.newPage();
  await sida.goto("http://localhost:3411/apps/app/skript/snorning.html");
  await sida.waitForFunction(() => window.data);
  const { antal } = await sida.evaluate(() => window.data);
  await rm(till, { recursive: true, force: true });
  await mkdir(till, { recursive: true });
  for (const [namn, steg] of Object.entries(antal)) {
    for (let n = 1; n <= steg; n++) {
      const png = await sida.evaluate(([a, b, c]) => window.rita(a, b, c), [namn, n, SKALA]);
      await sharp(Buffer.from(png.split(",")[1], "base64")).webp({ quality: 74, alphaQuality: 85, effort: 5 }).toFile(`${till}${namn}-${n}.webp`);
    }
  }
  const filer = await readdir(till);
  let summa = 0;
  for (const f of filer) summa += (await stat(till + f)).size;
  console.log(`${filer.length} steg, ${(summa / 1e6).toFixed(1)} MB`);
} finally {
  await webb.close();
  await server.close();
}
