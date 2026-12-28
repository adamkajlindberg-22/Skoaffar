import { exempelskor, tolkaSamtal } from "@kardua/shopify";
import { texter as delade } from "@kardua/texter";
import { describe, expect, it } from "vitest";
import { egnaVerktyg, forEgnaSkor, type Eget } from "@/lib/egnaskor";
import { formatera } from "@/lib/formatera";
import { saknar } from "@/lib/skal";
import { snabbval, svara } from "@/lib/vidare";

const namn = (samtal: string[]) => svara(exempelskor, samtal).traffar.map((x) => x.sko.namn);

describe("följdfrågor", () => {
  it("bygger på det som sagts förut", () => {
    expect(namn(["Svarta sneakers", "Samma, men i vit"])).toEqual(["Kvarter"]);
    expect(svara(exempelskor, ["Sneakers", "De ska klara regn"]).fraga).toMatchObject({ kategori: ["sneakers"], vader: ["regn"] });
  });
  it("glömmer en fråga utan träff, så att nästa inte också blir tom", () => {
    const tom = svara(exempelskor, ["Sneakers", "Billigare än 100 kr"]);
    expect(tom.traffar).toEqual([]);
    expect(tom.minns).toEqual(["Sneakers"]);
    expect(namn(["Sneakers", "Billigare än 100 kr", "Samma, men i vit"])).toEqual(namn(["Sneakers", "Samma, men i vit"]));
  });
  it("svarar inte på en vårdfråga med skor, och minns den inte", () => {
    const svar = svara(exempelskor, ["Sneakers", "Jag har ont i hälen"]);
    expect(svar).toMatchObject({ vard: true, traffar: [], minns: ["Sneakers"] });
    expect(snabbval(exempelskor, svar)).toEqual([]);
  });
});

describe("snabbvalen", () => {
  it("leder alltid till en sko som inte redan syns, eller till färre skor", () => {
    for (const fraga of ["Sneakers", "Något till en middag", "Kängor för slask", "Bröllop på gräs", "Ballerinor", "svart"]) {
      const svar = svara(exempelskor, [fraga]);
      const visade = svar.traffar.map((x) => x.sko.handle);
      const val = snabbval(exempelskor, svar);
      expect(val.length).toBeLessThanOrEqual(4);
      for (const v of val) {
        const nya = svara(exempelskor, [fraga, v]).traffar.map((x) => x.sko.handle);
        expect(nya.length, `${fraga} > ${v}`).toBeGreaterThan(0);
        expect(nya.join(), `${fraga} > ${v}`).not.toBe(visade.join());
      }
    }
  });
  it("billigare är billigare än den billigaste som syns", () => {
    const svar = svara(exempelskor, ["Något till en middag"]);
    const billigare = snabbval(exempelskor, svar).find((v) => v.startsWith("Billigare"));
    const lagst = Math.min(...svar.traffar.map((x) => x.sko.pris.belopp));
    if (billigare) for (const x of svara(exempelskor, ["Något till en middag", billigare]).traffar) expect(x.sko.pris.belopp).toBeLessThan(lagst);
  });
  it("lovar aldrig regn med en sko som inte klarar det", () => {
    for (const fraga of ["Sneakers", "Ballerinor", "Kängor"]) {
      const val = snabbval(exempelskor, svara(exempelskor, [fraga])).find((v) => v.includes("regn"));
      if (val) expect(svara(exempelskor, [fraga, val]).traffar[0]!.sko.vader).toContain("regn");
    }
  });
});

it("säger vad en föreslagen sko inte är gjord för", () => {
  const omvag = exempelskor.find((s) => s.handle === "omvag")!;
  expect(saknar(omvag, tolkaSamtal(["för regn"]))).toBe("Inte gjord för regn.");
  expect(saknar(omvag, tolkaSamtal(["för gata"]))).toBeNull();
});

describe("frågor om skor man redan har", () => {
  const ord = ({ sokning }: typeof delade.sv | typeof delade.en) => (n: Eget) => `${sokning.verktygsnamn[n]} ${sokning.verktygsord[n]}`;
  const [sv, en] = [ord(delade.sv), ord(delade.en)];
  it("pekar på rätt verktyg", () => {
    for (const n of egnaVerktyg) expect([sv(n).length, en(n).length].every((l) => l > 8), n).toBe(true);
    expect(forEgnaSkor("Hälen glider i mina sneakers")).toEqual(["snorningen"]);
    expect(forEgnaSkor("Går det att laga ett hål i sulan?")).toEqual(["laga"]);
    expect(forEgnaSkor("Vad ska jag packa till resan?")).toEqual(["packa"]);
    expect(forEgnaSkor("Can a cobbler fix them?", en)).toEqual(["laga"]);
    expect(forEgnaSkor("Ska jag behålla eller byta skorna som kom?")).toContain("provrundan");
  });
  it("men inte när man letar efter nya", () => {
    for (const f of ["Något vitt till ett bröllop på gräs, under 1 500 kronor", "Kängor som klarar slask", "Svarta sneakers i 42", "Ballerina med låg klack", "Hållbara skor till jobbet"]) expect(forEgnaSkor(f, sv), f).toEqual([]);
    for (const f of ["Something white for a wedding on grass", "Boots for slush", "Black sneakers in 42", "Ballet flats with a low heel"]) expect(forEgnaSkor(f, en), f).toEqual([]);
  });
});

it("tal i texterna skrivs som språket vill ha dem", () => {
  const komma = (n: number) => String(n).replace(".", ",");
  expect(formatera("{mm} mm", { mm: 2.5 }, komma)).toBe("2,5 mm");
  expect(formatera("{antal, plural, one {# par} other {# par i {eu}}}", { antal: 2, eu: 42.5 }, komma)).toBe("2 par i 42,5");
  expect(formatera("{storlek} sitter", { storlek: "10.5" }, komma)).toBe("10.5 sitter");
  const lager = "{ny} {lager, select, true {finns} other {är slut}}.";
  expect([formatera(lager, { ny: 43, lager: "true" }), formatera(lager, { ny: 43, lager: "false" })]).toEqual(["43 finns.", "43 är slut."]);
});
