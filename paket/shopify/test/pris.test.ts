import { expect, it } from "vitest";
import { prislage, type Pris, type Storlek } from "../src";

const kr = (belopp: number): Pris => ({ belopp, valuta: "SEK" });
const storlek = (eu: number, pris: number | null, iLager = true) => ({ eu, iLager, pris: pris === null ? undefined : kr(pris) }) as unknown as Storlek;
const sko = (mer: object = {}) => ({ pris: kr(979), lagstaPris30: null, storlekar: [storlek(41, null), storlek(42, null)], ...mer });

it("ett vanligt pris är bara priset", () => expect(prislage(sko())).toEqual({ nu: kr(979), fran: false, fore: null }));

it("sänkt: det lägsta priset de senaste 30 dagarna stryks, aldrig det ordinarie", () => {
  const nedsatt = { ...sko({ lagstaPris30: kr(1199) }), forePris: kr(1499) };
  expect(prislage(nedsatt).fore).toEqual(kr(1199));
  expect(prislage(nedsatt, 42).fore).toEqual(kr(1199));
});

it("storlekar som kostar olika: från, tills en storlek är vald, och då den storlekens pris utan något struket", () => {
  const olika = sko({ lagstaPris30: kr(1199), storlekar: [storlek(41, null), storlek(46, 1099)] });
  expect(prislage(olika)).toEqual({ nu: kr(979), fran: true, fore: kr(1199) });
  expect(prislage(olika, 46)).toEqual({ nu: kr(1099), fran: false, fore: null });
  expect(prislage(olika, 41)).toEqual({ nu: kr(979), fran: false, fore: kr(1199) });
});

it("en dyrare storlek som är slut gör inte priset till ett från-pris", () => expect(prislage(sko({ storlekar: [storlek(41, null), storlek(46, 1099, false)] })).fran).toBe(false));
