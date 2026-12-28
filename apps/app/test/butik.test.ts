import type { Fotpar } from "@kardua/passform";
import { exempelskor, sok, tolkaFraga } from "@kardua/shopify";
import { describe, expect, it } from "vitest";
import { iFoten, skons } from "@/lib/foten";
import { leveransdag, visaPris } from "@/lib/form";
import { andraRader, byggExempelkorg } from "@/lib/korg";
import { basta, delaUpp, exempelfot, harMatt } from "@/lib/passa";
import { arVardfraga, varfor } from "@/lib/skal";

const fot = (mm: number): Fotpar => ({ vanster: { langd: mm, fel: 2 }, hoger: { langd: mm, fel: 2 }, metod: "linjal" });

describe("Sitter på mig", () => {
  it("visar allt utan fotpass och när filtret är av", () => {
    expect(delaUpp(exempelskor, null, true)).toMatchObject({ dolda: 0, utanMatt: 0 });
    expect(delaUpp(exempelskor, fot(180), false).visas).toHaveLength(exempelskor.length);
  });
  it("räknar varje dold sko en gång, och skor utan innermått för sig", () => {
    for (const mm of [180, 230, 264, 300]) {
      const { visas, dolda, utanMatt } = delaUpp(exempelskor, fot(mm), true);
      expect(visas.length + dolda + utanMatt).toBe(exempelskor.length);
      expect(visas.every(harMatt)).toBe(true);
      expect(utanMatt).toBe(exempelskor.filter((s) => !harMatt(s)).length);
    }
    expect(delaUpp(exempelskor, fot(180), true).visas).toHaveLength(0);
  });
  it("föreslår aldrig en storlek som är slut", () => {
    for (const s of exempelskor) {
      const b = basta(s, exempelfot);
      if (b) expect(s.storlekar.find((x) => x.eu === b.storlek.eu)?.iLager).toBe(true);
    }
  });
});

describe("Fråga", () => {
  it("säger bara sådant som står i skons uppgifter", () => {
    const svar = sok(exempelskor, tolkaFraga("Kängor som klarar slask"));
    expect(svar.length).toBeGreaterThan(0);
    for (const { sko, skal } of svar.slice(0, 3)) {
      expect(varfor(sko, skal)).toMatch(/^[A-ZÅÄÖ].*\.$/);
      if (varfor(sko, skal).includes("slask")) expect(sko.vader).toContain("slask");
    }
    expect(varfor(exempelskor[0]!, [])).toBe(`${exempelskor[0]!.rubrik.sv}.`);
  });
  it("skickar vidare frågor om ont och sår, men inte vanliga ord som liknar dem", () => {
    for (const f of ["Jag har ont i hälen", "skavsår av lågskor", "skor för diabetiker", "min fot värker", "my heel hurts"]) expect(arVardfraga(f), f).toBe(true);
    for (const f of ["skor till kontoret", "något till fronten", "en frontmans skor", "vita skor under 1500"]) expect(arVardfraga(f), f).toBe(false);
  });
});

describe("exempelkorgen", () => {
  const variant = exempelskor[0]!.storlekar[0]!.variantId;
  it("summerar och går aldrig att köpa", () => {
    const k = byggExempelkorg([[variant, 2]]);
    expect(k.summa.belopp).toBe(exempelskor[0]!.pris.belopp * 2);
    expect(k).toMatchObject({ exempel: true, kassa: null });
  });
  it("byter storlek på samma plats i korgen, och tar bort vid noll", () => {
    expect(andraRader([["a", 1], ["b", 2]], "a", 1, "c")).toEqual([["c", 1], ["b", 2]]);
    expect(andraRader([["a", 1], ["b", 2]], "b", 99)).toEqual([["a", 1], ["b", 10]]);
    expect(andraRader([["a", 1], ["b", 2]], "a", 0)).toEqual([["b", 2]]);
  });
  it("hoppar över skor som inte finns", () => expect(byggExempelkorg([["borta", 1]]).rader).toEqual([]));
});

it("skriver priser som på sajten", () => {
  expect(visaPris({ belopp: 1299, valuta: "SEK" })).toBe("1\u00a0299\u00a0kr");
  expect(visaPris({ belopp: 899.5, valuta: "SEK" })).toBe("899,50\u00a0kr");
});

it("räknar leveransen i arbetsdagar", () => {
  expect(leveransdag(1, new Date(2026, 11, 25, 10)).getDate()).toBe(28); // fredag till måndag
  expect(leveransdag(1, new Date(2026, 11, 21, 15)).getDate()).toBe(23); // efter 14 går den dagen efter
});

it("vet när lampan är inne i foten", () => {
  expect(iFoten(50, 52, skons)).toBe(true);
  expect(iFoten(25, 10, skons)).toBe(true); // underbenet
  expect(iFoten(70, 30, skons)).toBe(false); // luften ovanför tårna
  expect(iFoten(50, 80, skons)).toBe(false); // sockeln
  expect(iFoten(95, 55, skons)).toBe(false);
});
