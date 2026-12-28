import { describe, expect, it } from "vitest";
import { bedomPar, inreMatt, slutsald, valjStorlek, type Fotpar } from "../src";

const fot = (langd: number, bredd?: number): Fotpar => ({ vanster: { langd: langd - 2, bredd, fel: 2 }, hoger: { langd, bredd, fel: 2 }, metod: "linjal" });
/** Sneaker: 10 till 15 mm luft. */
const s = (eu: number, langd: number, bredd: number, iLager = true) => ({ eu, matt: inreMatt(eu, langd, bredd), iLager });

describe("längd och bredd tillsammans", () => {
  it("en sko som är smalare än foten sitter inte, fast längden stämmer", () => {
    expect(bedomPar(fot(270, 101), inreMatt(42, 282, 101), "sneaker")).toBe("sitter");
    expect(bedomPar(fot(270, 105), inreMatt(42, 282, 101), "sneaker")).toBe("sitter");
    expect(bedomPar(fot(270, 106), inreMatt(42, 282, 101), "sneaker")).toBe("smal");
  });
  it("utan bredd på foten eller skon räknas bara längden", () => {
    expect(bedomPar(fot(270), inreMatt(42, 282, 101), "sneaker")).toBe("sitter");
    expect(bedomPar(fot(270, 120), inreMatt(42, 282), "sneaker")).toBe("sitter");
  });
  it("är längden fel sägs det först", () => {
    expect(bedomPar(fot(270, 120), inreMatt(41, 276, 99), "sneaker")).toBe("tajt");
    expect(bedomPar(fot(270, 120), inreMatt(45, 300, 104), "sneaker")).toBe("glappar");
  });
  it("den bredaste foten avgör, även när den är kortast", () => {
    const olika: Fotpar = { vanster: { langd: 266, bredd: 108, fel: 2 }, hoger: { langd: 270, bredd: 100, fel: 2 }, metod: "linjal" };
    expect(bedomPar(olika, inreMatt(42, 282, 101), "sneaker")).toBe("smal");
  });
});

describe("bästa storleken av en sko", () => {
  const sko = [s(41, 275, 99), s(42, 282, 101), s(43, 289, 103), s(44, 296, 105)];
  it("säger smal när längden stämmer men inte bredden", () => {
    expect(valjStorlek(sko, fot(270, 110), "sneaker")).toMatchObject({ storlek: { eu: 42 }, passning: "smal" });
  });
  it("hoppar aldrig över en slutsåld storlek när två är möjliga", () => {
    const utan43 = sko.map((x) => (x.eu === 43 ? { ...x, iLager: false } : x));
    expect(valjStorlek(sko, fot(271), "sneaker")?.alternativ?.eu).toBe(43);
    const val = valjStorlek(utan43, fot(271), "sneaker");
    expect([val?.storlek.eu, val?.alternativ]).toEqual([42, null]);
  });
  it("räknar bara med uppmätta storlekar, om inget annat sägs", () => {
    const raknad = [{ eu: 42, matt: null, iLager: true }];
    expect(valjStorlek(raknad, fot(268), "sneaker")).toBeNull();
    expect(valjStorlek(raknad, fot(268), "sneaker", undefined, { raknade: true })?.storlek.eu).toBe(42);
  });
  it("berättar när den rätta storleken är slut, men bara om ingen annan sitter", () => {
    const utan42 = sko.map((x) => (x.eu === 42 ? { ...x, iLager: false } : x));
    expect(slutsald(utan42, fot(270), "sneaker")?.eu).toBe(42);
    expect(slutsald(sko, fot(270), "sneaker")).toBeNull();
    expect(slutsald(utan42, fot(270, 115), "sneaker")).toBeNull();
  });
});
