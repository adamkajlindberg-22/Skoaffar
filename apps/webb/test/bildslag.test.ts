import { readFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { arVit, matBild } from "../src/lib/server/bildslag";
import { arFranShopify } from "../src/lib/server/signatur";
import { fokusera, KORT, ryms, skalaSizes, stallVit } from "../src/lib/vitbild";

const bild = (n: string) => join(__dirname, "../public/bilder", n);
const pa = async (botten: string, b: number, h: number, skobredd: number) => sharp({ create: { width: b, height: h, channels: 3, background: botten } }).composite([{ input: await sharp(bild("omvag-fri.webp")).resize(skobredd).png().toBuffer() }]).jpeg({ quality: 88 }).toBuffer();

describe("produktbilder på vit botten", () => {
  it("hittar skon, hur tätt den än är fotad och hur vit botten än är", async () => {
    for (const [botten, b, h, sko] of [["#ffffff", 2000, 2000, 1700], ["#f4f4f2", 600, 600, 500], ["#ffffff", 1200, 1600, 700], ["#fafafa", 1600, 900, 1500]] as const) {
      const v = await matBild(await pa(botten, b, h, sko));
      expect(arVit(v), `${botten} ${b}×${h}`).toBe(true);
      expect(v.b).toBeLessThanOrEqual(sko / b + 0.03);
      expect(v.b).toBeGreaterThan((sko / b) * 0.7);
      expect(v.form).toBeCloseTo(b / h, 1);
      if (arVit(v)) expect(v.ljus * Number.parseInt(botten.slice(1, 3), 16)).toBeGreaterThan(251);
    }
  });
  it("alla skor blir lika breda på kortet och står på samma linje", async () => {
    const mitt = await Promise.all(([["#ffffff", 2000, 2000, 1700], ["#f4f4f2", 600, 600, 300], ["#ffffff", 1200, 1600, 700]] as const).map(async ([botten, b, h, sko]) => {
      const v = await matBild(await pa(botten, b, h, sko));
      if (!arVit(v)) throw new Error("inte vit");
      const ruta = 10 / 11, { style } = stallVit(v, ruta);
      const [, , dy, s] = String((style as Record<string, unknown>)["--stall"]).match(/translate\((.+)%, (.+)%\) scale\((.+)\)/)!.map(Number);
      const [bb, bh] = v.form >= ruta ? [1, ruta / v.form] : [v.form / ruta, 1];
      return { bredd: v.b * bb * s!, golv: 0.5 + (v.y + v.h - 0.5) * bh * s! + dy! / 100 };
    }));
    for (const m of mitt) { expect(m.bredd).toBeCloseTo(KORT.bredd, 1); expect(m.golv).toBeCloseTo(KORT.golv, 2); }
  });
  it("ett miljöfoto är inte vitt, och skon hittas i det", async () => {
    for (const [n, x, sula] of [["omvag.webp", 0.5, 0.6], ["backe.webp", 0.5, 0.7], ["premiar.webp", 0.5, 0.82], ["omvag-par.webp", 0.65, 0.72], ["backe-par.webp", 0.68, 0.72]] as const) {
      const v = await matBild(readFileSync(bild(n)));
      expect(arVit(v), n).toBe(false);
      expect(Math.abs(v.x + v.b / 2 - x), `${n} i sidled`).toBeLessThan(0.17);
      expect(v.y + v.h, `${n}, sulan`).toBeGreaterThan(sula - 0.05);
    }
  });
  it("beskär runt motivet, och vet när det inte får plats", () => {
    const m = { x: 0.6, y: 0.4, b: 0.3, h: 0.4, form: 1.5 };
    expect(fokusera(m, 0.9)).toBe("100% 50%");
    expect(ryms(m, 0.9)).toBe(1);
    expect(ryms({ ...m, x: 0.1, b: 0.8 }, 0.8)).toBeLessThan(0.7);
  });
  it("hämtar bilden lika mycket skarpare som den visas större", () => {
    expect(skalaSizes("(min-width: 1100px) 25vw, 50vw", 1.2)).toBe("(min-width: 1100px) 30vw, 60vw");
    expect(skalaSizes("460px", 0.5)).toBe("230px");
  });
});

describe("meddelanden från Shopify", () => {
  it("godtas bara med rätt signatur", async () => {
    const { createHmac } = await import("node:crypto");
    const kropp = Buffer.from('{"id":1}'), ratt = createHmac("sha256", "hemlig").update(kropp).digest("base64");
    expect(arFranShopify(kropp, ratt, "hemlig")).toBe(true);
    expect(arFranShopify(Buffer.from('{"id":2}'), ratt, "hemlig")).toBe(false);
    expect(arFranShopify(kropp, null, "hemlig")).toBe(false);
    expect(arFranShopify(kropp, "abc", "hemlig")).toBe(false);
  });
});
