import { describe, expect, it } from "vitest";
import { lasMatt, lasOnskan, skrivMatt, skrivOnskan, type Fotpar } from "../src";

const par: Fotpar = { vanster: { langd: 264, fel: 2, bredd: 98 }, hoger: { langd: 267, fel: 2 }, metod: "linjal" };
const las = (q: string) => lasMatt(new URLSearchParams(q));

describe("mått i en länk", () => {
  it("kommer fram som de skickades", () => expect(las(skrivMatt({ namn: "Åsa & Bo", par }))).toEqual({ namn: "Åsa & Bo", par }));
  it("skickar inte med Du som namn, för då läser mottagaren om sig själv", () => {
    for (const namn of ["Du", "You"]) expect(las(skrivMatt({ namn, par }))?.namn).toBe("");
  });
  it("behåller att måtten kom från en sko, som är osäkrare", () => {
    const m = las(skrivMatt({ namn: "", par: { ...par, metod: "sko" } }))!;
    expect(m.par.metod).toBe("sko");
    expect(m.par.vanster.fel).toBeGreaterThan(2);
  });
  it.each(["", "v=264", "v=264&h=abc", "v=20&h=267", "v=264&h=900", "v=230&h=290"])("säger nej till %s", (q) => expect(las(q)).toBeNull());
  it("släpper en orimlig bredd men behåller längden", () => expect(las("v=264&h=267&vb=9000")?.par.vanster).toEqual({ langd: 264, fel: 2 }));
  it("rensar namnet från kod och kapar det", () => {
    expect(las("v=264&h=267&n=" + encodeURIComponent("<b>Maja\n</b>"))?.namn).toBe("bMaja/b");
    expect(las("v=264&h=267&n=" + "a".repeat(90))?.namn).toHaveLength(40);
  });
});

describe("en önskelista i en länk", () => {
  const lista = (q: string) => lasOnskan(new URLSearchParams(q));
  it("har med vems den är och måtten", () => expect(lista(`urval=omvag,torg&${skrivOnskan({ namn: "Maja", par })}`)).toEqual({ namn: "Maja", par }));
  it("fungerar utan fotpass", () => expect(lista(skrivOnskan(null))).toEqual({ namn: "", par: null }));
  it("är inte en önskelista bara för att skorna är utvalda", () => expect(lista("urval=omvag,torg")).toBeNull());
  it("släpper mått som inte går att tro på", () => expect(lista("onskar=1&v=20&h=267&n=Maja")).toEqual({ namn: "", par: null }));
});
