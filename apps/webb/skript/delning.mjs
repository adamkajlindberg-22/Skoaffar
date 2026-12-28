/**
 * Bilderna som syns när någon delar en sida i ett meddelande: node skript/delning.mjs
 *
 * 1200 × 630 i JPG. Appar som WhatsApp och iMessage hoppar över bilder som väger för mycket, och alla kan inte läsa WebP.
 * Skorna från skoväggen skärs ur miljöfotot, så att de står kvar i sin nisch. Kör om när ett foto byts.
 */
import { mkdir } from "node:fs/promises";
import sharp from "sharp";
import { miljoer } from "../src/lib/miljoer.ts";

const bilder = new URL("../public/bilder/", import.meta.url).pathname;
const ut = new URL("../public/delning/", import.meta.url).pathname;
await mkdir(ut, { recursive: true });
const FORM = 1200 / 630;

/** Så stort utsnitt som ryms, runt en punkt i procent av bilden. */
const runt = (b, h, x, y, bredd = 1) => {
  const w = Math.min(b, h * FORM) * bredd, k = w / FORM;
  return { left: Math.round(Math.min(b - w, Math.max(0, (b * x) / 100 - w / 2))), top: Math.round(Math.min(h - k, Math.max(0, (h * y) / 100 - k / 2))), width: Math.floor(w), height: Math.floor(k) };
};
async function skar(fil, namn, x, y, bredd) {
  const { width, height } = await sharp(`${bilder}${fil}.webp`).metadata();
  const { size } = await sharp(`${bilder}${fil}.webp`).extract(runt(width, height, x, y, bredd)).resize(1200, 630).sharpen({ sigma: 0.5 }).jpeg({ quality: 80, mozjpeg: true, chromaSubsampling: "4:4:4" }).toFile(`${ut}${namn}.jpg`);
  console.log(`${namn}.jpg ${Math.round(size / 1024)} kB`);
}

/* Miljöerna, runt samma fokus som sidan använder. */
const fler = { "hero-rontgen": [52, 50], packa: [60, 60], svep: [50, 55], dans: [50, 60], skovagg: [50, 52] };
for (const [namn, m] of Object.entries(miljoer)) if (!m.fil && namn !== "borta" && !namn.startsWith("kat-")) await skar(namn, namn, ...m.fokus);
for (const [namn, fokus] of Object.entries(fler)) await skar(namn, namn, ...fokus);
/* Den tomma hyllan och skon utan snören säger ingenting i ett meddelande. */
await skar("hyllan-fylld", "hyllan", 50, 50);
await skar("hero-dag", "snorning", 62, 42, 0.62);

/* Tre byxor bredvid varandra säger vad Matcha gör. */
await sharp({ create: { width: 1200, height: 630, channels: 3, background: "#ffffff" } })
  .composite(await Promise.all([1, 2, 3].map(async (i) => ({ left: (i - 1) * 402, top: 0, input: await sharp(`${bilder}matcha-${i}.webp`).extract({ left: 0, top: 260, width: 850, height: 1340 }).resize(396, 630, { position: "bottom" }).toBuffer() }))))
  .jpeg({ quality: 80, mozjpeg: true, chromaSubsampling: "4:4:4" }).toFile(`${ut}matcha.jpg`);

/* Tre platser att gå till säger vad Hjälp mig välja gör. */
await sharp({ create: { width: 1200, height: 630, channels: 3, background: "#ffffff" } })
  .composite(await Promise.all([["regn", 50, 66], ["dans", 72, 78], ["backe-par", 66, 56]].map(async ([fil, x, y], i) => {
    const { width, height } = await sharp(`${bilder}${fil}.webp`).metadata(), h = Math.round(height * 0.7), w = Math.round((h * 396) / 630);
    const left = Math.round(Math.min(width - w, Math.max(0, (width * x) / 100 - w / 2))), top = Math.round(Math.min(height - h, Math.max(0, (height * y) / 100 - h / 2)));
    return { left: i * 402, top: 0, input: await sharp(`${bilder}${fil}.webp`).extract({ left, top, width: w, height: h }).resize(396, 630).toBuffer() };
  })))
  .jpeg({ quality: 80, mozjpeg: true, chromaSubsampling: "4:4:4" }).toFile(`${ut}valj.jpg`);

/* Paren som är fotade för sig. */
for (const s of ["omvag", "kvarter", "sent", "kaj"]) await skar(`${s}-par`, `${s}-par`, 63, 71, 0.56);
for (const s of ["backe", "trapp"]) await skar(`${s}-par`, `${s}-par`, 67, 52, 0.72);
for (const s of ["torg", "vals"]) await skar(`${s}-par`, `${s}-par`, 66, 66, 0.56);

/* Skorna på skoväggen. Ramarna är desamma som i bildverkstad/skovagg.py, i ett foto som är 1920 brett. */
const vagg = {
  alle: [255, 124, 498, 346.5], station: [533, 186, 789, 347], stig: [837, 189, 1086, 347], grus: [1138, 230, 1392, 347], pol: [1437, 120, 1677, 347], varv: [1138, 543, 1396, 664.5],
  foaje: [240, 880, 503, 978], mote: [549, 867, 820, 977], premiar: [858, 845, 1095, 977.5], brygga: [1140, 879, 1390, 979], sondag: [1432, 878, 1683, 978],
};
for (const [s, [x0, y0, x1, y1]] of Object.entries(vagg)) {
  const w = Math.max((x1 - x0) * 1.85, (y1 - y0) * 1.6 * FORM);
  await skar("skovagg", s, (x0 + x1) / 38.4, (y0 + y1) / 21.6 - 1.2, w / 1920);
}
