import { expect, test } from "vitest";
import { skapaFotoval } from "../src/lib/fotoval";

const a = { uri: "a", bredd: 1, hojd: 1 }, b = { uri: "b", bredd: 1, hojd: 1 };

test("ett tryck innan fotot är klart väntar in det", async () => {
  const val = skapaFotoval(), ordning: string[] = [];
  let klart = (_: typeof a) => {};
  const visat = val.valj(() => new Promise((r) => { klart = r; })).then(() => ordning.push("visat"));
  const tryck = val.invanta(null).then((f) => { ordning.push("tryckt"); return f; });
  klart(a);
  await visat;
  expect(await tryck).toEqual(a);
  expect(ordning).toEqual(["visat", "tryckt"]);
  expect(await val.invanta(b)).toEqual(b);
});
test("ångrar man sig i bildväljaren, eller säger nej till kameran, gäller det foto man hade", async () => {
  for (const svar of [null, "nekad"] as const) {
    const val = skapaFotoval(), visat = val.valj(async () => svar), tryck = val.invanta(b);
    await visat;
    expect(await tryck).toEqual(b);
  }
});
test("ett trasigt foto stoppar trycket", async () => {
  const val = skapaFotoval(), visat = val.valj(async () => { throw new Error("trasig"); }), tryck = val.invanta(b);
  await expect(visat).rejects.toThrow();
  expect(await tryck).toBeUndefined();
});
