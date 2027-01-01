import { describe, expect, it } from "vitest";
import { stadaHyllsko, stadaLista, stadaPar, stadaPerson, stadaSvep } from "../src";

const par = { vanster: { langd: 264, fel: 2 }, hoger: { langd: 267, fel: 4, bredd: 101 }, metod: "sko" as const };
const sko = { id: "a", handle: "backe", namn: "Backe", bild: "/bilder/backe-fri.webp", form: "hog", eu: 42, inre: 283, pris: 1799, material: "lader", vader: ["regn"], underlag: ["gata"], burna: ["2026-12-01"], forut: 3, vardad: null, paVag: false, kom: "2026-11-20", tillagd: "2026-11-20", svar: "perfekt" };
const start = { bild: null, form: null, underlag: [] as string[], forut: 0, svar: null };

describe("sparade uppgifter lagas när de läses", () => {
  it("det som är helt ändras inte", () => {
    expect(stadaPar(par)).toEqual(par);
    expect(stadaHyllsko(sko, start)).toEqual(sko);
    expect(stadaPerson({ id: "p", namn: "Du", par, uppdaterad: "2026-12-01T10:00:00.000Z" }, { namn: "Du" })).toEqual({ id: "p", namn: "Du", par, uppdaterad: "2026-12-01T10:00:00.000Z" });
  });
  it("fält från en äldre version fylls i", () => {
    const { underlag: _, forut: __, svar: ___, ...gammal } = sko;
    expect(stadaHyllsko(gammal, start)).toEqual({ ...sko, underlag: [], forut: 0, svar: null });
    expect(stadaPar({ vanster: { langd: 264 }, hoger: { langd: 267 } })).toEqual({ vanster: { langd: 264, fel: 2 }, hoger: { langd: 267, fel: 2 }, metod: "linjal" });
  });
  it("trasiga värden byts mot tomma, aldrig mot påhittade", () => {
    const s = stadaHyllsko({ ...sko, eu: "42", pris: NaN, vader: "regn", burna: ["2026-12-01", "i går", 7, "2026-13-45"], vardad: 5, svar: "bra", forut: -4, kom: "x", form: 3 }, start)!;
    expect(s).toMatchObject({ eu: null, pris: null, vader: [], burna: ["2026-12-01"], vardad: null, svar: null, forut: 0, kom: null, form: null });
  });
  it("bilden, sorten och färgen på en köpt sko följer med, men bara om de går att läsa", () => {
    const vitt = { x: 0.1, y: 0.2, b: 0.8, h: 0.5, form: 1.5, ljus: 1 };
    expect([stadaHyllsko({ ...sko, form: "skaft" }, start)!.form, stadaHyllsko({ ...sko, form: "okänd" }, start)!.form]).toEqual(["skaft", null]);
    expect(stadaHyllsko({ ...sko, vitt, typ: "kanga", farg: "brun" }, start)).toMatchObject({ vitt, typ: "kanga", farg: "brun" });
    expect(stadaHyllsko({ ...sko, vitt: { ...vitt, b: 0 }, typ: "träsko", farg: 4 }, start)).toMatchObject({ vitt: null, typ: null, farg: null });
    expect(stadaHyllsko({ ...sko, vitt: { x: 1 } }, start)).toMatchObject({ vitt: null });
  });
  it("mått som inte går att läsa ger inget fotpass, hellre än fel storlek", () => {
    for (const p of [null, 5, {}, { vanster: { langd: "264" }, hoger: { langd: 267 } }, { vanster: { langd: 9 }, hoger: { langd: 267 } }]) expect(stadaPar(p)).toBeNull();
    expect(stadaPerson({ id: "p", par: null }, {})).toBeNull();
  });
  it("en dålig rad tar inte med sig de andra", () => {
    expect(stadaLista([null, sko, "x", { id: 4 }, { id: "b" }, { id: "c", namn: "C" }], (x) => stadaHyllsko(x, start)).map((s) => (s as unknown as typeof sko).id)).toEqual(["a", "c"]);
    expect(stadaLista(undefined, (x) => stadaHyllsko(x, start))).toEqual([]);
    expect(stadaSvep([{ handle: "pol", ja: true }, null, { ja: true }, { handle: "torg", ja: "ja" }])).toEqual([{ handle: "pol", ja: true }, { handle: "torg", ja: false }]);
  });
});
