import { exempelskor, tolkaSamtal } from "@kardua/shopify";
import { describe, expect, it } from "vitest";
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
