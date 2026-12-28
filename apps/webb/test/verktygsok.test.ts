import en from "@kardua/texter/en.json";
import sv from "@kardua/texter/sv.json";
import { describe, expect, it } from "vitest";
import { forEgnaSkor, sokbara, sokVerktyg, type Sokbart } from "../src/lib/verktygsok";

const ord = (t: typeof sv | typeof en) => (n: Sokbart) => `${t.sokning.verktygsnamn[n]} ${t.sokning.verktygsord[n]}`;
const namn = (l: readonly (readonly [Sokbart, unknown])[]) => l.map(([n]) => n);

describe("sökningen bland verktygen", () => {
  it("varje verktyg har namn och ord på båda språken", () => {
    for (const [n] of sokbara) for (const t of [sv, en]) expect(ord(t)(n).length).toBeGreaterThan(8);
  });
  it("hittar rätt på det man känner, redan medan man skriver", () => {
    expect(namn(sokVerktyg("häle", ord(sv)))).toEqual(["snorningen"]);
    expect(namn(sokVerktyg("skomak", ord(sv)))).toEqual(["laga"]);
    expect(namn(sokVerktyg("måttbl", ord(sv)))).toEqual(["fotpasset"]);
    expect(namn(sokVerktyg("blister", ord(en)))).toEqual(["snorningen"]);
    expect(sokVerktyg("vita sneakers", ord(sv))).toEqual([]);
    expect(sokVerktyg("a", ord(sv))).toEqual([]);
  });
  it("Fråga pekar på verktyget när det gäller skor man har", () => {
    expect(namn(forEgnaSkor("Hälen glider i mina sneakers", ord(sv)))).toEqual(["snorningen"]);
    expect(namn(forEgnaSkor("Går det att laga ett hål i sulan?", ord(sv)))).toEqual(["laga"]);
    expect(namn(forEgnaSkor("Ska jag byta storlek eller behålla dem?", ord(sv)))).toContain("provrundan");
    expect(namn(forEgnaSkor("Can a cobbler fix them?", ord(en)))).toEqual(["laga"]);
  });
  it("men inte när man letar efter nya", () => {
    for (const f of ["Något vitt till ett bröllop på gräs, under 1 500 kronor", "Kängor som klarar slask", "Svarta sneakers i 42", "Ballerina med låg klack", "Hållbara skor till jobbet", "Vill prova vita sneakers hemma"]) expect(forEgnaSkor(f, ord(sv)), f).toEqual([]);
    for (const f of ["Something white for a wedding on grass", "Boots for slush", "Black sneakers in 42", "Ballet flats with a low heel"]) expect(forEgnaSkor(f, ord(en)), f).toEqual([]);
  });
});
