import { texter as delade } from "@kardua/texter";
import { describe, expect, it } from "vitest";
import en from "../texter/en.json";
import sv from "../texter/sv.json";
import { formatera } from "@/lib/formatera";
import { rada, t, valjSprak } from "@/lib/texter";

function platta(o: object, vag = ""): Map<string, string> {
  return new Map(Object.entries(o).flatMap(([k, v]) => (typeof v === "string" ? [[vag + k, v] as const] : [...platta(v as object, `${vag}${k}.`)])));
}
const varden = (s: string) => [...new Set([...s.matchAll(/\{(\w+)[,}]/g)].map((m) => m[1]!))].sort();

describe("appens texter", () => {
  const [s, e] = [platta(sv), platta(en)];
  it("har samma nycklar och samma värden på båda språken", () => {
    expect([...e.keys()].sort()).toEqual([...s.keys()].sort());
    for (const [k, v] of s) expect(varden(e.get(k)!), k).toEqual(varden(v));
  });
  it("saknar lämnade klamrar, utropstecken, emojier och långa tankstreck", () => {
    for (const [k, v] of [...s, ...e]) {
      expect(v.match(/\{/g)?.length ?? 0, k).toBe(v.match(/\}/g)?.length ?? 0);
      expect(v, k).not.toMatch(/[!—–]|\p{Extended_Pictographic}/u);
    }
  });
});

describe("textformatet", () => {
  it("klarar alla texter som appen delar med sajten", () => {
    for (const texter of [delade.sv, delade.en, sv, en]) {
      for (const [k, v] of platta(texter)) {
        for (const n of [0, 1, 7]) {
          const ut = formatera(v, Object.fromEntries(varden(v).map((namn) => [namn, n])));
          expect(ut, k).not.toMatch(/[{}]|#(?!\d)|plural|undefined/);
        }
      }
    }
  });
  it("böjer och räknar", () => {
    const text = "{antal, plural, =0 {Inga} one {# par, {namn}} other {# par}} kvar";
    expect(formatera(text, { antal: 0 })).toBe("Inga kvar");
    expect(formatera(text, { antal: 1, namn: "Omväg" })).toBe("1 par, Omväg kvar");
    expect(formatera(text, { antal: 12 })).toBe("12 par kvar");
  });
});

it("väljer språk efter telefonens lista", () => {
  expect(valjSprak(["sv", "en"])).toBe("sv");
  expect(valjSprak(["de", "sv"])).toBe("sv");
  expect(valjSprak(["fi", "en"])).toBe("en");
  expect(valjSprak(["fr"])).toBe("en");
  expect(valjSprak([])).toBe("sv");
});

it("radar upp ord som man gör i skrift", () => {
  expect(rada([])).toBe("");
  expect(rada(["regn"])).toBe("regn");
  expect(rada(["gräs", "regn", "slask"])).toBe("gräs, regn och slask");
  expect(t("app.korg.storlek", { storlek: "42,5" })).toBe("Storlek 42,5");
});
