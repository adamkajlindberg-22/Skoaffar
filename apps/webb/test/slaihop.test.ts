import { describe, expect, it } from "vitest";
import type { Hyllsko, Kund, Person } from "../src/lib/kund";
import { basAv, slaIhop } from "../src/lib/slaihop";

const sko = (id: string, mer: Partial<Hyllsko> = {}): Hyllsko => ({ id, handle: id, namn: id, bild: null, form: "lag", eu: 42, pris: 1299, material: "lader", vader: [], underlag: [], burna: [], forut: 0, vardad: null, paVag: false, tillagd: "2026-11-01", svar: null, ...mer });
const fot = { langd: 264, fel: 1 };
const person = (id: string, uppdaterad: string, langd = 264): Person => ({ id, namn: id, uppdaterad, par: { vanster: { ...fot, langd }, hoger: fot, metod: "linjal" } });
const kund = (mer: Partial<Kund> = {}): Kund => ({ personer: [], aktiv: null, hylla: [], svep: [], stad: null, ...mer });

describe("när webbläsaren och kontot möts", () => {
  it("första inloggningen tappar inget på någon sida", () => {
    const ihop = slaIhop(kund({ hylla: [sko("a")], personer: [person("jag", "2026-12-01")], aktiv: "jag" }), kund({ hylla: [sko("b")], stad: "umea" }));
    expect(ihop.hylla.map((s) => s.id)).toEqual(["a", "b"]);
    expect(ihop).toMatchObject({ aktiv: "jag", stad: "umea" });
  });
  it("samma sko på två enheter lägger ihop dagarna", () => {
    const [s] = slaIhop(kund({ hylla: [sko("a", { burna: ["2026-12-03"], paVag: true })] }), kund({ hylla: [sko("a", { burna: ["2026-12-01", "2026-12-03"], vardad: "2026-11-20", svar: "perfekt" })] })).hylla;
    expect(s).toMatchObject({ burna: ["2026-12-01", "2026-12-03"], vardad: "2026-11-20", svar: "perfekt", paVag: false });
  });
  it("det senast mätta fotpasset gäller", () => {
    const ihop = slaIhop(kund({ personer: [person("jag", "2026-12-01", 260)] }), kund({ personer: [person("jag", "2026-12-05", 266)] }));
    expect(ihop.personer[0]?.par.vanster.langd).toBe(266);
  });
  it("en sko som tagits bort på en annan enhet kommer inte tillbaka", () => {
    const forut = kund({ hylla: [sko("a"), sko("b")] });
    expect(slaIhop(forut, kund({ hylla: [sko("b")] }), basAv(forut)).hylla.map((s) => s.id)).toEqual(["b"]);
    expect(slaIhop(kund({ hylla: [sko("b")] }), forut, basAv(forut)).hylla.map((s) => s.id)).toEqual(["b"]);
  });
  it("en ny sko på vardera sidan finns kvar efter senaste sparningen", () => {
    const forut = kund({ hylla: [sko("a")] });
    const ihop = slaIhop(kund({ hylla: [sko("a"), sko("ny1")] }), kund({ hylla: [sko("a"), sko("ny2")] }), basAv(forut));
    expect(ihop.hylla.map((s) => s.id)).toEqual(["a", "ny1", "ny2"]);
  });
  it("aktivt fotpass som inte finns kvar byts mot ett som finns", () => {
    expect(slaIhop(kund({ aktiv: "borta" }), kund({ personer: [person("jag", "2026-12-01")] })).aktiv).toBe("jag");
  });
  it("att slå ihop två gånger ger samma sak", () => {
    const a = kund({ hylla: [sko("a", { burna: ["2026-12-01"] })], svep: [{ handle: "x", ja: true }] });
    const en = slaIhop(a, kund({ hylla: [sko("b")] }));
    expect(slaIhop(en, en, basAv(en))).toEqual(en);
  });
});
