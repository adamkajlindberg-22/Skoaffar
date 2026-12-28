import { describe, expect, it } from "vitest";
import { exempelskor, fragarKlader, grad, plaggen, tillfallen, utanLast, valjAlla, valjTre, type Sits, type Sko } from "../src";

const sitter = (): Sits => "sitter";
const namn = (v: { sko: Sko }[]) => v.map((x) => x.sko.handle);

describe("raden på kortet", () => {
  it("säger vad det är för sko men inte lästen, på båda språken", () => {
    for (const s of exempelskor) for (const l of ["sv", "en"] as const) expect(utanLast(s.rubrik[l])).not.toMatch(/läst|last$|,/);
    expect(utanLast("Löpsko i väv")).toBe("Löpsko i väv");
  });
});

describe("Hjälp mig välja", () => {
  it("varje tillfälle har minst ett par i exempelbutiken, och aldrig fler än tre föreslås", () => {
    for (const f of tillfallen) {
      const { val, stammer } = valjTre(exempelskor, { for: f, till: null, max: null }, sitter);
      expect(val.length, f).toBeGreaterThan(0);
      expect(val.length, f).toBeLessThanOrEqual(3);
      expect(stammer, f).toBe(true);
    }
  });
  it("regn och slask ger bara skor som klarar båda", () => {
    for (const { sko } of valjAlla(exempelskor, { for: "regn", till: null, max: null }, sitter)) expect(sko.vader).toEqual(expect.arrayContaining(["regn", "slask"]));
  });
  it("till festen aldrig löpskor, tofflor eller gummi", () => {
    for (const { sko } of valjAlla(exempelskor, { for: "fest", till: null, max: null }, sitter)) { expect(["lopskor", "tofflor"]).not.toContain(sko.kategori); expect(sko.material.ovandel).not.toBe("gummi"); }
  });
  it("till kontoret aldrig löpskor, sandaler eller tofflor", () => {
    for (const { sko } of valjAlla(exempelskor, { for: "kontor", till: null, max: null }, sitter)) expect(["lopskor", "sandaler", "tofflor"]).not.toContain(sko.kategori);
  });
  it("det som föreslås går till plagget och håller sig under taket, för alla plagg", () => {
    for (const till of plaggen) for (const max of [1000, 1500, 2000]) {
      const { val, stammer } = valjTre(exempelskor, { for: "kontor", till, max }, sitter);
      if (stammer) for (const { sko } of val) { expect(grad(till, sko.farg!)).toBeGreaterThanOrEqual(2); expect(sko.pris.belopp).toBeLessThanOrEqual(max); }
    }
  });
  it("samma modell i två färger föreslås inte bredvid varandra när det finns annat", () => {
    const { val } = valjTre(exempelskor, { for: "regn", till: null, max: null }, sitter);
    for (const a of val) for (const b of val) expect(a.sko.syskon.includes(b.sko.handle)).toBe(false);
  });
  it("en sko som inte sitter föreslås aldrig så länge en annan gör det", () => {
    const alla = namn(valjTre(exempelskor, { for: "kontor", till: null, max: null }, sitter).val);
    const utan = valjTre(exempelskor, { for: "kontor", till: null, max: null }, (s) => (s.handle === alla[0] ? "sitter_inte" : "sitter"));
    expect(namn(utan.val)).not.toContain(alla[0]);
    expect(utan.stammer).toBe(true);
  });
  it("en lite rymlig sko är närmast, men då sägs det", () => {
    const { val, stammer } = valjTre(exempelskor, { for: "lopning", till: null, max: null }, () => "nara");
    expect([val.length, val[0]!.sits, stammer]).toEqual([1, "nara", false]);
    expect(namn(valjTre(exempelskor, { for: "skog", till: null, max: null }, (s) => (s.handle === "grus" ? "sitter" : "nara")).val)).toEqual(["grus"]);
  });
  it("en sko som sitter går före en vi inte har mått på", () => {
    const { val } = valjTre(exempelskor, { for: "skog", till: null, max: null }, (s) => (s.handle === "stig" ? "sitter" : "okand"));
    expect(namn(val)[0]).toBe("stig");
  });
  it("stämmer inget sägs det, och det som skiljer står på skon", () => {
    const { val, stammer } = valjTre(exempelskor, { for: "skog", till: null, max: 500 }, sitter);
    expect(stammer).toBe(false);
    expect(val.length).toBeGreaterThan(0);
    for (const v of val) expect(v.over).toBe(v.sko.pris.belopp - 500);
  });
  it("hellre fel färg än över budget, och hellre dyrare än en sko som inte sitter", () => {
    const [bas] = exempelskor.filter((s) => s.kategori === "loafers");
    const gjord = (handle: string, farg: Sko["farg"], belopp: number): Sko => ({ ...bas!, handle, farg, syskon: [], pris: { belopp, valuta: "SEK" } });
    const skor = [gjord("krock", "marin", 900), gjord("dyr", "konjak", 1900), gjord("trang", "konjak", 900)];
    const sits = (s: Sko): Sits => (s.handle === "trang" ? "sitter_inte" : "sitter");
    expect(grad("marin", "marin")).toBeLessThan(2);
    expect(namn(valjTre(skor, { for: "kontor", till: "marin", max: 1000 }, sits).val)).toEqual(["krock"]);
    expect(namn(valjTre(skor.slice(1), { for: "kontor", till: "marin", max: 1000 }, sits).val)).toEqual(["dyr"]);
  });
  it("förslagen är av olika sort när det går, och kunden kan hålla sig till en", () => {
    const fest = { for: "fest", till: null, max: null } as const;
    const { val, sorter } = valjTre(exempelskor, fest, sitter);
    expect(new Set(val.map((v) => v.sko.kategori)).size).toBe(3);
    expect(sorter).toEqual(expect.arrayContaining(["finskor", "ballerinor", "pumps", "loafers"]));
    for (const sort of sorter) for (const v of valjTre(exempelskor, fest, sitter, sort).val) expect(v.sko.kategori).toBe(sort);
    expect(valjTre(exempelskor, fest, (s) => (s.kategori === "pumps" ? "sitter_inte" : "sitter")).sorter).not.toContain("pumps");
  });
  it("kläderna spelar ingen roll på löprundan, i skogen och hemma", () => {
    expect(tillfallen.filter(fragarKlader)).toEqual(["regn", "kontor", "fest", "sommar"]);
  });
});
