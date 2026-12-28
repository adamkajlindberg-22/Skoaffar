import { inreMatt } from "@kardua/passform";
import type { Sko } from "@kardua/shopify";
import { describe, expect, it } from "vitest";
import { tolkaStorlek } from "@/lib/hylla";
import type { Hyllsko } from "@/lib/kund";
import { motHyllan } from "@/lib/passa";

const egen = (mer: Partial<Hyllsko>): Hyllsko => ({ id: "1", handle: "trapp", namn: "Trapp", bild: null, form: "hog", eu: 42, inre: 278, pris: null, material: "lader", vader: [], underlag: [], burna: [], forut: 5, vardad: null, paVag: false, tillagd: "2026-10-01", svar: "perfekt", ...mer });
const storlek = { eu: 43, variantId: "v", iLager: true, matt: inreMatt(43, 285) };
const sko = { handle: "backe", bilder: { form: "hog" } as Sko["bilder"] };

describe("jämfört med skor man redan har", () => {
  it("räknar skillnaden inuti", () => expect(motHyllan([egen({})], sko, storlek)).toEqual({ namn: "Trapp", eu: 42, svar: "perfekt", mm: 7, raknad: false }));
  it("tar helst en som sitter perfekt, av samma sort, som används mest", () => {
    const l = [egen({ namn: "Lag", form: "lag", forut: 400 }), egen({ namn: "Sällan" }), egen({ namn: "Ofta", forut: 90 }), egen({ namn: "Stor", svar: "for_stor", forut: 900 })];
    expect(motHyllan(l, sko, storlek)?.namn).toBe("Ofta");
  });
  it("säger till när den egna skon bara är räknad från storleken", () => expect(motHyllan([egen({ inre: null, handle: null, eu: 42 })], sko, storlek)).toMatchObject({ mm: 5, raknad: true }));
  it("säger inget utan svar, storlek eller mått, om skor på väg eller om samma sko", () => {
    for (const s of [{ svar: null }, { eu: null }, { paVag: true }, { handle: "backe", eu: 43 }]) expect(motHyllan([egen(s)], sko, storlek)).toBeNull();
    expect(motHyllan([egen({})], sko, { ...storlek, matt: null })).toBeNull();
  });
  it("läser storleken så som man skriver den", () => {
    expect(["42", "42,5", " 42.5 ", "42.3", "", "abc", "270", "0"].map(tolkaStorlek)).toEqual([42, 42.5, 42.5, 42.5, null, null, null, null]);
  });
});
