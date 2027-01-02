import { exempelskor, paVaggen, sokLista, sortbild, sorter, sorterI, tillfallen, vaggplatser, vaggplatserHog } from "@kardua/shopify";
import { texter } from "@kardua/texter";
import { describe, expect, it } from "vitest";
import { vaggen } from "@/lib/vaggen";

describe("bredden i appen", () => {
  it("har en friställd bild av varje sort och varje sko, inbyggd i appen", async () => {
    /* Appen har inga typer för Node, och behöver dem bara här. */
    const { existsSync, readFileSync } = await import("node:fs" as string);
    const kod = readFileSync(new URL("../src/lib/bilder.ts", import.meta.url), "utf8");
    const fria = [...Object.values(sortbild), ...exempelskor.flatMap((s) => s.bilder.fri?.replace(/^\/bilder\/|-fri\.webp$/g, "") ?? [])];
    for (const n of new Set(fria)) {
      expect(kod, n).toContain(`"${n}-fri": require(`);
      expect(existsSync(new URL(`../assets/bilder/${n}-fri.webp`, import.meta.url)), n).toBe(true);
    }
  });
  it("visar varje sort på skoväggen, inom fotot och utan att rutorna krockar", () => {
    expect(sorterI(exempelskor)).toEqual(sorter);
    for (const vagg of [vaggplatser, vaggplatserHog]) {
      expect(new Set(vagg.map((p) => p.sort))).toEqual(new Set(sorter));
      expect(vagg.filter((p) => p.gummi)).toHaveLength(1);
      for (const p of vagg) expect([p.x > 0, p.y > 0, p.x + p.b < 100, p.y + p.h < 100]).toEqual([true, true, true, true]);
      for (const [i, a] of vagg.entries()) for (const b of vagg.slice(i + 1)) expect(a.x + a.b <= b.x || b.x + b.b <= a.x || a.y + a.h <= b.y + 0.01 || b.y + b.h <= a.y + 0.01, `${a.sort} ${b.sort}`).toBe(true);
    }
  });
  it("visar väggen först från fem sorter, och lovar bara det som finns", () => {
    const utan = (...bort: string[]) => exempelskor.filter((s) => !bort.includes(s.kategori));
    expect(paVaggen([])).toBeNull();
    expect(paVaggen(utan("sneakers", "kangor", "loafers", "pumps", "lopskor", "finskor"))).toBeNull();
    const fem = paVaggen(utan("sneakers", "kangor", "loafers", "pumps", "lopskor"))!;
    expect(fem.text).toBe("textKort");
    expect(new Set(fem.platser(vaggplatserHog).map((p) => p.sort))).toEqual(new Set(["stovlar", "finskor", "ballerinor", "sandaler", "tofflor"]));
    expect(paVaggen(exempelskor)!.text).toBe("text");
    expect(paVaggen(exempelskor)!.platser(vaggplatserHog)).toHaveLength(vaggplatserHog.length);
    expect(paVaggen(exempelskor.filter((s) => s.material.ovandel !== "gummi"))!.platser(vaggplatserHog).some((p) => p.gummi)).toBe(false);
  });
  it("låter alla namn få plats på hyllkanten, från 320 punkter och uppåt och med stor text", async () => {
    const bredd = await textbredd("Hylla");
    for (const sprak of ["sv", "en"] as const) for (const skarm of [320, 340, 360, 375, 390, 412, 440, 600, 800, 860, 1000, 1280]) for (const text of [0.85, 1, 1.15, 2, 3]) {
      const { hog, kant, namn } = vaggen(skarm, text);
      expect(namn, `${skarm}`).toBeGreaterThan(13);
      expect(namn, `${skarm} ${text}`).toBeLessThanOrEqual(kant);
      const t = texter[sprak];
      const ord = (hog ? vaggplatserHog : vaggplatser).map((p) => {
        const b = bredd(p.gummi ? t.start.skovaggen.gummistovlar : t.kategori[p.sort]) * namn, mitt = ((p.x + p.b / 2) * skarm) / 100;
        return { vad: `${sprak} ${skarm} ${text} ${p.sort}`, y: Math.round(p.y + p.h), fran: mitt - b / 2, till: mitt + b / 2 };
      });
      for (const a of ord) { expect(a.fran, a.vad).toBeGreaterThan(8); expect(a.till, a.vad).toBeLessThan(skarm - 8); }
      for (const [i, a] of ord.entries()) for (const b of ord.slice(i + 1)) if (a.y === b.y) expect(Math.max(a.fran, b.fran) - Math.min(a.till, b.till), `${a.vad} och ${b.vad}`).toBeGreaterThan(6);
    }
  });
  it("varje genväg ger skor, på båda språken", () => {
    for (const sprak of ["sv", "en"] as const) {
      const t = texter[sprak];
      for (const n of tillfallen) expect(sokLista(exempelskor, t.meny.tillfalle[n].sok).length, `${sprak} ${n}`).toBeGreaterThan(0);
      expect(sokLista(exempelskor, t.start.skovaggen.gummistovlar).map((s) => s.namn)).toEqual(["Pöl"]);
    }
  });
});

/** Hur bred en text är i ett av appens snitt, i andelar av textstorleken. Läser teckenbredderna direkt ur typsnittsfilen. */
async function textbredd(snitt: string): Promise<(text: string) => number> {
  const { readFileSync } = await import("node:fs" as string);
  const fil: Uint8Array = readFileSync(new URL(`../../../paket/design/typsnitt/app/Kardua-${snitt}.ttf`, import.meta.url));
  const v = new DataView(fil.buffer, fil.byteOffset, fil.byteLength);
  const tabell = (namn: string) => { for (let i = 0; i < v.getUint16(4); i++) if (String.fromCharCode(...fil.subarray(12 + i * 16, 16 + i * 16)) === namn) return v.getUint32(20 + i * 16); throw new Error(namn); };
  const cmap = tabell("cmap"), hmtx = tabell("hmtx"), antal = v.getUint16(tabell("hhea") + 34), em = v.getUint16(tabell("head") + 18);
  let del = 0;
  for (let i = 0; i < v.getUint16(cmap + 2); i++) { const d = cmap + v.getUint32(cmap + 8 + i * 8); if (v.getUint16(d) === 4) del = d; }
  const seg = v.getUint16(del + 6);
  const tecken = (c: number) => {
    for (let i = 0; i < seg; i += 2) if (c <= v.getUint16(del + 14 + i)) {
      const start = v.getUint16(del + 16 + seg + i), steg = v.getUint16(del + 16 + 2 * seg + i), plats = del + 16 + 3 * seg + i, hopp = v.getUint16(plats);
      if (c < start) break;
      return hopp ? v.getUint16(plats + hopp + (c - start) * 2) : (c + steg) & 0xffff;
    }
    throw new Error(`saknar tecknet ${String.fromCharCode(c)}`);
  };
  return (text) => [...text].reduce((s, c) => s + v.getUint16(hmtx + Math.min(tecken(c.charCodeAt(0)), antal - 1) * 4) / em, 0);
}
