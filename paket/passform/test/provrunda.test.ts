import { describe, expect, it } from "vitest";
import { bytStorlek, domProvrundan, inreMatt, motsager, provfragor, provskal, provstalle, type Provsvar } from "../src";

const bra: Provsvar = { tarna: "lagom", bredden: "lagom", vristen: "lagom", halen: "sitter" };
const dom = (s: Partial<Provsvar>, snoren = true) => domProvrundan({ ...bra, ...s }, snoren);

describe("provrundan", () => {
  it("behåller ett par som sitter", () => expect(dom({})).toEqual({ rad: "behall", snora: null, svar: "perfekt" }));
  it("tårna går före allt annat", () => {
    for (const halen of provfragor.halen) for (const bredden of provfragor.bredden) expect(dom({ tarna: "tar_i", halen, bredden })).toEqual({ rad: "storre", snora: null, svar: "for_liten" });
  });
  it("för lång sko är bara ett fel när hälen inte sitter", () => {
    expect(dom({ tarna: "langt" })).toMatchObject({ rad: "behall", svar: "lite_stor" });
    expect(dom({ tarna: "langt", halen: "glider" })).toMatchObject({ rad: "mindre", svar: "lite_stor" });
    expect(dom({ tarna: "langt", halen: "ur" })).toMatchObject({ rad: "mindre", svar: "for_stor" });
  });
  it("provar snöret före ett byte, men bara i skor som har snören", () => {
    expect(dom({ halen: "glider" })).toMatchObject({ rad: "snora", snora: "halen" });
    expect(dom({ bredden: "trycker" })).toMatchObject({ rad: "snora", snora: "framfot" });
    expect(dom({ vristen: "trycker" })).toMatchObject({ rad: "snora", snora: "vrist" });
    expect(dom({ bredden: "trycker" }, false)).toMatchObject({ rad: "bredare", snora: null });
    expect(dom({ halen: "ur" }, false)).toMatchObject({ rad: "mindre", snora: null });
    expect(dom({ halen: "glider" }, false)).toMatchObject({ rad: "behall", snora: null });
  });
  it("har ett svar på varje kombination och råder aldrig till snörning utan snören", () => {
    for (const tarna of provfragor.tarna) for (const bredden of provfragor.bredden) for (const vristen of provfragor.vristen) for (const halen of provfragor.halen) for (const snoren of [true, false]) {
      const d = domProvrundan({ tarna, bredden, vristen, halen }, snoren);
      expect(d.rad === "snora").toBe(d.snora !== null);
      if (!snoren) expect(d.snora).toBeNull();
    }
  });
});

describe("skälet och stället", () => {
  it("varje råd har ett skäl", () => {
    const skal = (s: Partial<Provsvar>, snoren = true) => provskal(dom(s, snoren), { ...bra, ...s });
    expect([skal({}), skal({ tarna: "langt" }), skal({ halen: "glider" }, false), skal({ halen: "glider" }), skal({ tarna: "tar_i" }), skal({ tarna: "langt", halen: "ur" }), skal({ halen: "ur" }, false), skal({ bredden: "trycker" }, false)])
      .toEqual(["perfekt", "langt", "glider", "halen", "storre", "mindre", "ur", "bredare"]);
  });
  it("bilden lyser där det är fel, och ingenstans när allt är bra", () => {
    expect([provstalle(dom({})), provstalle(dom({ tarna: "tar_i" })), provstalle(dom({ halen: "glider" })), provstalle(dom({ vristen: "trycker" })), provstalle(dom({ bredden: "trycker" }))]).toEqual([null, "tarna", "halen", "vristen", "bredden"]);
  });
  it("märker när måttet säger emot foten", () => {
    expect([motsager("storre", "sitter"), motsager("storre", "tajt"), motsager("mindre", "sitter"), motsager("mindre", "glappar"), motsager("behall", "klammer"), motsager("snora", "sitter")]).toEqual([true, false, true, false, false, false]);
  });
});

describe("byta storlek", () => {
  const rad = [41, 42, 43].map((eu) => ({ eu, iLager: eu !== 43, matt: inreMatt(eu, eu * 6.5 + 7) }));
  const par = { vanster: { langd: 266, fel: 1 }, hoger: { langd: 268, fel: 1 }, metod: "linjal" as const };
  it("tar storleken närmast och räknar skillnaden", () => {
    expect(bytStorlek(rad, 42, "storre", "sneaker", par)).toMatchObject({ storlek: { eu: 43, iLager: false }, mm: 7, luft: 19 });
    expect(bytStorlek(rad, 42, "mindre", "sneaker", null)).toMatchObject({ storlek: { eu: 41 }, mm: -6, passning: null, luft: null });
  });
  it("säger inget när storleken inte finns eller måttet saknas", () => {
    expect(bytStorlek(rad, 43, "storre", "sneaker", par)).toBeNull();
    expect(bytStorlek(rad, 41, "mindre", "sneaker", par)).toBeNull();
    expect(bytStorlek([{ eu: 42, matt: null }, { eu: 43, matt: null }], 42, "storre", "sneaker", par)).toMatchObject({ mm: null, passning: null, luft: null });
  });
});
