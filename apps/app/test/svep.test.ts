import "./telefon";
import { exempelskor } from "@kardua/shopify";
import { describe, expect, it } from "vitest";
import { gilla, kundforrad, svaraSvep } from "@/lib/kund";
import { smak, SVEP_ANTAL, sveptAt } from "@/lib/smak";
import { allaKort, angra, badaGillade, fas, lamnaOver, mina, nyaKort, svara, type Omgang } from "@/lib/svep";

const alla = (o: Omgang, f: (i: number) => boolean) => o.hog.reduce((x, _, i) => svara(x, f(i)), o);

describe("fingret", () => {
  it("svarar på ett tydligt drag eller en snabb knyck, annars läggs kortet tillbaka", () => {
    expect(sveptAt(100, 0, 300)).toBe(true);
    expect(sveptAt(-100, 0, 300)).toBe(false);
    expect(sveptAt(30, 900, 300)).toBe(true);
    expect(sveptAt(30, 100, 300)).toBeNull();
    expect(sveptAt(30, -900, 300)).toBeNull();
  });
});

describe("högen", () => {
  it("går igenom alla kort en gång och går att ångra", () => {
    const o = allaKort(exempelskor);
    expect(new Set(o.hog.map((s) => s.handle)).size).toBe(Math.min(SVEP_ANTAL, exempelskor.length));
    /* Första korten visar bredden: aldrig två av samma sort efter varandra. */
    expect(o.hog.some((s, i) => s.kategori === o.hog[i - 1]?.kategori)).toBe(false);
    const klar = alla(o, () => true);
    expect(fas(klar)).toBe("klar");
    expect(svara(klar, true)).toBe(klar);
    expect(fas(angra(klar))).toBe("svep");
    expect(mina(angra(o))).toEqual([]);
  });
  it("lägger inte skor man har svarat på i högen igen", () => {
    expect(nyaKort(exempelskor, [{ handle: "omvag", ja: false }]).hog.map((s) => s.handle)).not.toContain("omvag");
  });
  it("jämför två först när båda är klara", () => {
    const forsta = alla(allaKort(exempelskor, true), (i) => i < 3);
    expect(fas(forsta)).toBe("byt");
    const bada = alla(lamnaOver(forsta), (i) => i > 1);
    expect(fas(bada)).toBe("klar");
    expect(badaGillade(bada)).toEqual([bada.hog[2]]);
  });
});

it("säger inget om smaken efter en enda sko", () => {
  expect(smak(exempelskor.slice(0, 1), [])).toEqual({ ord: [], helst: null });
  const morka = exempelskor.filter((s) => s.farg === "svart");
  expect(smak(morka, exempelskor.filter((s) => s.farg !== "svart")).ord).toContain("morka");
});

it("sparar ett svar per sko, det senaste sist", () => {
  svaraSvep("omvag", true); svaraSvep("kaj", false); svaraSvep("omvag", false); gilla("sent", true);
  expect(kundforrad.las().svep).toEqual([{ handle: "kaj", ja: false }, { handle: "omvag", ja: false }, { handle: "sent", ja: true }]);
  gilla("sent", false);
  expect(kundforrad.las().svep.map((s) => s.handle)).toEqual(["kaj", "omvag"]);
});
