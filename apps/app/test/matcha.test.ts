import { exempelskor, plaggen } from "@kardua/shopify";
import { texter as delade } from "@kardua/texter";
import { zlibSync } from "fflate";
import { describe, expect, it, vi } from "vitest";
import type { Hyllsko } from "@/lib/kund";
import { arPlagg, battre, hyllanTill, iFotot, skorTill } from "@/lib/matcha";
import { franBas64, lasPng, mitten } from "@/lib/png";
import { skoaret } from "@/lib/skoaret";

vi.mock("expo-image-manipulator", () => ({ ImageManipulator: {}, SaveFormat: {} }));
const { tolka } = await import("@/lib/plaggfarg");

const hyllsko = (over: Partial<Hyllsko> = {}): Hyllsko => ({ id: "a", handle: null, namn: "Sommarskorna", foto: null, eu: null, pris: 1000, material: "lader", vader: ["torrt"], burna: [], forut: 0, vardad: null, paVag: false, tillagd: "2026-01-01", ...over });

/** En liten PNG med ett eget filter på varje rad, så som telefonerna skriver dem. */
function png(bredd: number, rader: { filter: number; ra: number[] }[], sort: 2 | 6 = 2) {
  const del = (namn: string, data: Uint8Array) => { const u = new Uint8Array(12 + data.length); new DataView(u.buffer).setUint32(0, data.length); u.set([...namn].map((c) => c.charCodeAt(0)), 4); u.set(data, 8); return u; };
  const huvud = new Uint8Array(13);
  new DataView(huvud.buffer).setUint32(0, bredd); new DataView(huvud.buffer).setUint32(4, rader.length); huvud.set([8, sort, 0, 0, 0], 8);
  return new Uint8Array([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10, ...del("IHDR", huvud), ...del("sRGB", new Uint8Array(1)), ...del("IDAT", zlibSync(new Uint8Array(rader.flatMap((r) => [r.filter, ...r.ra])))), ...del("IEND", new Uint8Array())]);
}

describe("färgen ur ett foto", () => {
  it("läser alla fem radfiltren i en PNG", () => {
    const fil = png(2, [
      { filter: 0, ra: [10, 20, 30, 40, 50, 60] }, { filter: 1, ra: [10, 20, 30, 30, 30, 30] }, { filter: 2, ra: [0, 0, 0, 0, 0, 0] },
      { filter: 3, ra: [5, 10, 15, 15, 15, 15] }, { filter: 4, ra: [0, 0, 0, 0, 0, 0] },
    ]);
    const rad = [[10, 20, 30], [40, 50, 60]];
    expect(lasPng(fil)).toEqual([...rad, ...rad, ...rad, ...rad, ...rad]);
  });
  it("klarar genomskinlighet, och säger nej till det den inte förstår", () => {
    expect(lasPng(png(1, [{ filter: 0, ra: [1, 2, 3, 255] }], 6))).toEqual([[1, 2, 3]]);
    expect(lasPng(new Uint8Array([0xff, 0xd8, 0xff]))).toBeNull();
  });
  it("tar bilden ur texten telefonen lämnar, med eller utan adress framför", () => {
    const bytes = Uint8Array.from({ length: 256 }, (_, i) => i);
    const text = btoa(String.fromCharCode(...bytes));
    expect([...franBas64(text)]).toEqual([...bytes]);
    expect([...franBas64(`data:image/png;base64,${text}`)]).toEqual([...bytes]);
  });
  it("låter inte en knapp eller en glänta ändra färgen", () => {
    expect(mitten([[30, 40, 70], [31, 41, 71], [255, 255, 255], [29, 39, 69], [0, 0, 0]])).toEqual([30, 40, 70]);
    expect(tolka([40, 50, 79])).toEqual({ plagg: "marin", ton: "rgb(49, 60, 92)" });
  });
});

describe("Matcha", () => {
  it("har skor, namn och en sko i fotot till varje plagg, på båda språken", () => {
    for (const p of plaggen) {
      const { grupper, bra } = skorTill(p, exempelskor, "alla");
      expect(grupper.length, p).toBeGreaterThan(0);
      expect(new Set([...grupper.flatMap((g) => g.skor), ...bra].map((s) => s.handle)).size).toBe(grupper.flatMap((g) => g.skor).length + bra.length);
      expect(iFotot.map(([h]) => h)).toContain(battre(p));
      for (const { matcha } of [delade.sv, delade.en]) expect([matcha.plagg[p], matcha.byxor[p]].every(Boolean), p).toBe(true);
    }
    expect([arPlagg("marin"), arPlagg("hej"), arPlagg(undefined)]).toEqual([true, false, false]);
  });
  it("visar paren på hyllan som går till plagget, men gissar inte färgen på egna foton", () => {
    const egna = [hyllsko({ id: "foto", foto: "a.jpg" }), hyllsko({ id: "vag", handle: "omvag", paVag: true }), hyllsko({ id: "sent", handle: "sent" }), hyllsko({ id: "omvag", handle: "omvag" })];
    expect(hyllanTill("marin", egna, exempelskor).map((x) => x.sko.id)).toEqual(["omvag"]);
  });
});

describe("Ditt skoår", () => {
  it("börjar med dagarna och slutar med bilden man skickar", () => {
    const burna = Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(2026, 8, 4 + i * 7, 12)).toISOString().slice(0, 10));
    const ar = skoaret([hyllsko({ namn: "Omväg", burna }), hyllsko({ id: "b", namn: "Backe", burna: ["2026-06-01"], tillagd: "2026-05-01" })], "2026-11-30")!;
    expect(ar.blad.map((b) => b.nyckel)).toEqual(["dagar", "varde", "veckodag", "glomd", "mest"]);
    expect(ar.blad.map((b) => b.stort)).toEqual(["13 dagar", "83\u00a0kr", "Fredag", "182 dagar", "12 gånger"]);
    expect(ar.blad.at(-1)!.text).toBe("Omväg gick mest, och har kostat 83\u00a0kr per gång.");
  });
  it("finns inte förrän något par har varit ute", () => {
    expect([skoaret([], "2026-11-30"), skoaret([hyllsko()], "2026-11-30")]).toEqual([null, null]);
  });
});
