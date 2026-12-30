import { exempelskor } from "@kardua/shopify";
import { describe, expect, it } from "vitest";
import { breddI, hyllsort, vittbredd } from "@/lib/frimatt";
import { exempelhylla, fargenAv, franButik, sortenAv, tillResa } from "@/lib/hylla";
import { snorad } from "@/lib/passa";

const bild = (n: string) => ({ bild: `/bilder/${n}-fri.webp` });

describe("sorten på en sko man själv har ställt på hyllan", () => {
  it("läses ur fotot", () => {
    expect([sortenAv(bild("premiar")), sortenAv(bild("varv")), sortenAv(bild("pol")), sortenAv(bild("omvag"))]).toEqual(["pump", "lopsko", "stovel", "sneaker"]);
    expect(sortenAv({ bild: "data:image/webp;base64,AAAA" })).toBeNull();
    expect(sortenAv({ bild: null })).toBeNull();
  });
  it("avgör om det finns snören, men skons egna uppgifter går före", () => {
    expect([snorad(bild("premiar"), undefined), snorad(bild("varv"), undefined), snorad(bild("foaje"), undefined), snorad(bild("mote"), undefined)]).toEqual([false, true, false, true]);
    expect(snorad({ bild: null }, undefined)).toBeNull();
    const backe = exempelskor.find((s) => s.handle === "backe")!;
    expect(snorad({ bild: null }, backe)).toBe(true);
    expect(snorad({ bild: null }, { ...backe, typ: "stovel", material: { ...backe.material, snoren: null } })).toBe(false);
  });
});

describe("en köpt sko på hyllan", () => {
  const backe = exempelskor.find((s) => s.handle === "backe")!;
  const vitt = { x: 0.1, y: 0.3, b: 0.8, h: 0.4, form: 1, ljus: 1 };
  const kopt = franButik({ ...backe, namn: "N".repeat(140), bilder: { ...backe.bilder, fri: null, form: null, kort: "https://cdn.shopify.com/a.jpg", vitt } }, 42);
  it("minns sorten, färgen och hur produktbilden ska ställas, även när skon har slutat säljas", () => {
    expect(kopt).toMatchObject({ typ: "kanga", farg: backe.farg, vitt, form: null });
    expect(kopt.namn).toHaveLength(80);
    expect([sortenAv(kopt), fargenAv(kopt), snorad(kopt, undefined)]).toEqual(["kanga", backe.farg, true]);
    expect(hyllsort(kopt)).toBe("vitt");
  });
  it("kostar det som storleken kostade", () => {
    const dyrare = { ...backe, storlekar: backe.storlekar.map((s) => (s.eu === 46 ? { ...s, pris: { belopp: 1999, valuta: "SEK" } } : s)) };
    expect([franButik(dyrare, 46).pris, franButik(dyrare, 42).pris]).toEqual([1999, backe.pris.belopp]);
  });
  it("får plats på hyllan, hur hög eller bred den än är", () => {
    expect(vittbredd(vitt, 17.5, 11)).toBe(17.5);
    expect(vittbredd({ ...vitt, b: 0.4, h: 0.8 }, 17.5, 11)).toBeCloseTo(5.5);
    expect(breddI("vitt", { ...vitt, b: 0.4, h: 0.8 }, 240, 110)).toBeCloseTo(55);
    expect(breddI("tavla", null, 240, 110)).toBeCloseTo(88);
    expect(hyllsort({ bild: null, form: null })).toBe("kartong");
  });
  it("exempelhyllan är våra egna foton och pekar aldrig på en sko i butiken", () => {
    const h = exempelhylla((id) => id);
    expect(h.every((s) => s.handle === null && hyllsort(s) !== "tavla" && s.bild!.startsWith("/bilder/"))).toBe(true);
    expect(tillResa({ ...h[2]!, underlag: [] }).underlag).toContain("sno");
  });
});
