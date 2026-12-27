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
  it("skräp i adressen ignoreras", () => expect(f("storlek=abc&sort=hej&pris=-4")).toMatchObject({ storlek: null, maxPris: null, sort: "valda" }));
  it("Sitter på mig är på när måtten finns och visar hur många som döljs", () => {
    const u = filtrera(exempelskor, f(""), exempelfot);
    expect(u.skor).toHaveLength(7);
    expect(u).toMatchObject({ dolda: 1, utanMatt: 1 });
    expect(filtrera(exempelskor, f("sitter=0"), exempelfot).skor).toHaveLength(8);
    expect(filtrera(exempelskor, f(""), null).dolda).toBe(0);
  });
  it("exempelfoten får storlekarna i designen", () => {
    const eu = Object.fromEntries(exempelskor.map((s) => [s.namn, basta(s, exempelfot)?.storlek.eu ?? null]));
    expect(eu).toEqual({ Omväg: 42, Kvarter: 42, Backe: 43, Torg: 41, Sent: 42, Trapp: null, Vals: 41, Kaj: 42 });
  });
});

describe("priser och dagar", () => {
  it("skriver priser som i Sverige", () => expect(visaPris({ belopp: 1299, valuta: "SEK" }, "sv").replace(/\s/g, " ")).toBe("1 299 kr"));
  it("räknar bara arbetsdagar", () => expect(leveransdag(3, new Date("2027-01-08T10:00:00")).getDate()).toBe(13));
  it("beställning på eftermiddagen går i väg nästa dag", () => expect(leveransdag(1, new Date("2027-01-04T15:00:00")).getDate()).toBe(6));
});
