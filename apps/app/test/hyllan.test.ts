import "./telefon";
import { antalGanger, bedomBredd } from "@kardua/passform";
import { exempelskor } from "@kardua/shopify";
import { expect, it } from "vitest";
import { senasteDagar, somDatum } from "@/lib/datum";
import { tolkaGanger, tolkaPris, tolkaStorlek } from "@/lib/form";
import { andraHyllsko, angraTaPa, kundforrad, laggPaHyllan, taPa } from "@/lib/kund";
import { domaBredd, mattFor } from "@/lib/passa";
import { EGET, fotoyta, platser } from "@/lib/stall";
import { skrivTal } from "@/lib/texter";

it("ger de senaste dagarna i ordning, även över ett månadsskifte och när klockan ställs om", () => {
  expect(senasteDagar(3, new Date(2026, 2, 1, 0, 30))).toEqual(["2026-02-27", "2026-02-28", "2026-03-01"]);
  const dagar = senasteDagar(14, new Date(2026, 2, 30, 23, 50));
  expect(new Set(dagar).size).toBe(14);
  expect(dagar.at(-1)).toBe("2026-03-30");
  expect(somDatum("2026-03-29").getDate()).toBe(29);
});
it("läser priset som folk skriver det", () => {
  expect(["1 299 kr", "1299", ""].map(tolkaPris)).toEqual([{ ok: true, kronor: 1299 }, { ok: true, kronor: 1299 }, { ok: true, kronor: null }]);
  for (const fel of ["abc", "0", "-5", "12,50"]) expect(tolkaPris(fel).ok, fel).toBe(false);
});
it("läser antalet gånger, och tomt är noll", () => {
  expect([tolkaGanger(""), tolkaGanger("20")]).toEqual([{ ok: true, antal: 0 }, { ok: true, antal: 20 }]);
  for (const fel of ["-4", "många", "1,5"]) expect(tolkaGanger(fel).ok, fel).toBe(false);
});
it("räknar gångerna innan hyllan, och en glömd dag går att fylla i och ta bort", () => {
  const id = laggPaHyllan({ namn: "Mina", forut: 20, burna: ["2026-12-01"] });
  const sko = () => kundforrad.las().hylla.find((s) => s.id === id)!;
  taPa(id, "2026-11-28"); taPa(id, "2026-11-28");
  expect(sko().burna).toEqual(["2026-11-28", "2026-12-01"]);
  expect(antalGanger(sko())).toBe(22);
  angraTaPa(id, "2026-12-01");
  andraHyllsko(id, () => ({ namn: "Dina", forut: 5 }));
  expect([sko().namn, antalGanger(sko())]).toEqual(["Dina", 6]);
});
it("dömer bredden på den bredaste foten", () => {
  const sko = exempelskor[0]!;
  const storlek = mattFor(sko.storlekar.find((s) => s.eu === 42)!);
  const fot = (bredd: number | null) => ({ langd: 264, fel: 2, ...(bredd ? { bredd } : {}) });
  const par = (v: number | null, h: number | null) => ({ vanster: fot(v), hoger: fot(h), metod: "linjal" as const });
  expect(domaBredd(sko, storlek, par(null, null))).toBeNull();
  expect(domaBredd(sko, storlek, par(90, 112))).toEqual(domaBredd(sko, storlek, par(112, 90)));
  expect(domaBredd(sko, storlek, par(90, 112))).toEqual(bedomBredd(fot(112), storlek, sko.typ));
  expect(domaBredd(sko, storlek, par(90, 112))).not.toBeNull();
});
it("visar hela kundens foto, så stort det går", () => {
  expect(fotoyta(null, 390, 422)).toEqual({ bredd: 390, hojd: 390 });
  expect(fotoyta({ bredd: 1200, hojd: 1600 }, 390, 420)).toEqual({ bredd: 315, hojd: 420 });
  expect(fotoyta({ bredd: 1600, hojd: 1200 }, 390, 420)).toEqual({ bredd: 390, hojd: 293 });
  for (const { x, y } of [EGET, ...Object.values(platser)]) expect(Math.min(x, y) > 0 && Math.max(x, y) < 1).toBe(true);
});
it("skriver negativa tal med riktigt minustecken", () => expect([skrivTal(-7), skrivTal(42.5)]).toEqual(["\u22127", "42,5"]));

it("läser storleken så som kunden skriver den", () => {
  expect(["42", "42,5", "42.5", ""].map(tolkaStorlek)).toEqual([{ ok: true, eu: 42 }, { ok: true, eu: 42.5 }, { ok: true, eu: 42.5 }, { ok: true, eu: null }]);
  for (const fel of ["9", "99", "stor"]) expect(tolkaStorlek(fel).ok, fel).toBe(false);
});
