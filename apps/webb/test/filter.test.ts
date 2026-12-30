import { exempelskor } from "@kardua/shopify";
import { describe, expect, it } from "vitest";
import { antalFilter, filtrera, lasFilter, skrivFilter } from "@/lib/filter";
import { basta, exempelfot } from "@/lib/passa";
import { leveransdag, visaPris } from "@/lib/form";

const f = (q: string) => lasFilter(new URLSearchParams(q));

describe("filter", () => {
  it("går att läsa och skriva utan att något försvinner", () => {
    const text = "q=vit&sitter=0&kategori=sneakers%2Ckangor&storlek=42&pris=1300&sort=pris";
    expect(skrivFilter(f(text))).toBe(text);
    expect(antalFilter(f(text))).toBe(4);
  });
  it("ett urval visar bara de skorna, och går att skicka som länk", () => {
    expect(skrivFilter(f("sitter=0&urval=backe%2Ckaj"))).toBe("sitter=0&urval=backe%2Ckaj");
    expect(filtrera(exempelskor, f("sitter=0&urval=backe,kaj,finnsinte"), exempelfot).skor.map((s) => s.handle).sort()).toEqual(["backe", "kaj"]);
  });
  it("en bred fot får inte se smala skor under Sitter på mig", () => {
    const bred = { ...exempelfot, vanster: { ...exempelfot.vanster, bredd: 112 }, hoger: { ...exempelfot.hoger, bredd: 112 } };
    const vanlig = filtrera(exempelskor, f(""), exempelfot).skor.map((s) => s.handle);
    const kvar = filtrera(exempelskor, f(""), bred);
    expect(vanlig).toContain("omvag");
    expect(kvar.skor.map((s) => s.handle)).not.toContain("omvag");
    expect(kvar.skor.length + kvar.dolda + kvar.utanMatt).toBe(exempelskor.length);
  });
  it("skräp i adressen ignoreras", () => expect(f("storlek=abc&sort=hej&pris=-4")).toMatchObject({ storlek: null, maxPris: null, sort: "valda" }));
  it("Sitter på mig är på när måtten finns och visar hur många som döljs", () => {
    const u = filtrera(exempelskor, f(""), exempelfot);
    expect(u.skor).toHaveLength(exempelskor.length - 1);
    /* Skon utan mått räknas inte som en som inte sitter. Det vet vi ju inte. */
    expect(u).toMatchObject({ dolda: 0, utanMatt: 1 });
    expect(filtrera(exempelskor, f("sitter=0"), exempelfot).skor).toHaveLength(exempelskor.length);
    expect(filtrera(exempelskor, f(""), null).dolda).toBe(0);
  });
  it("Gillade visar bara dem man gillat, också tillsammans med måtten", () => {
    expect(skrivFilter(f("gillade=1"))).toBe("gillade=1");
    const visa = (q: string, par = null as typeof exempelfot | null) => filtrera(exempelskor, f(q), par, ["omvag", "trapp"]).skor.map((s) => s.handle).sort();
    expect(visa("gillade=1")).toEqual(["omvag", "trapp"]);
    expect(visa("")).toHaveLength(exempelskor.length);
    const sitter = filtrera(exempelskor, f("gillade=1"), exempelfot, ["omvag", "trapp"]);
    expect(sitter.skor.map((s) => s.handle)).toEqual(["omvag"]);
  });
  it("exempelfoten får storlekarna i designen", () => {
    const eu = Object.fromEntries(exempelskor.map((s) => [s.namn, basta(s, exempelfot)?.storlek.eu ?? null]));
    expect(eu).toEqual({ Omväg: 42, Kvarter: 42, Backe: 43, Torg: 41, Sent: 42, Trapp: null, Vals: 41, Kaj: 42, Allé: 42, Station: 42, Pöl: 42, Stig: 42, Grus: 42, Varv: 42, Foajé: 41, Möte: 42, Premiär: 41, Brygga: 41, Söndag: 41 });
  });
});

describe("priser och dagar", () => {
  it("skriver priser som i Sverige", () => expect(visaPris({ belopp: 1299, valuta: "SEK" }, "sv").replace(/\s/g, " ")).toBe("1 299 kr"));
  it("räknar bara arbetsdagar", () => expect(leveransdag(3, new Date("2027-01-08T10:00:00")).getDate()).toBe(13));
  it("beställning på eftermiddagen går i väg nästa dag", () => expect(leveransdag(1, new Date("2027-01-11T15:00:00")).getDate()).toBe(13));
});
