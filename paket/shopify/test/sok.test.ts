import { describe, expect, it } from "vitest";
import { exempelskor, sok, tolkaFraga } from "../src";

const namn = (fraga: string) => sok(exempelskor, tolkaFraga(fraga)).map((t) => t.sko.namn);

describe("tolkaFraga", () => {
  it("förstår en hel mening", () => {
    const f = tolkaFraga("Bröllop på gräs i juni. Jag står inte ut i klack. Under 1 500 kronor.");
    expect(f).toMatchObject({ underlag: ["gras"], vader: ["varme"], maxPris: 1500, maxKlack: 30 });
  });
  it("priser på flera sätt", () => {
    expect(tolkaFraga("max 1200 kr").maxPris).toBe(1200);
    expect(tolkaFraga("billigare än 1.300:-").maxPris).toBe(1300);
    expect(tolkaFraga("mellan 900 och 1 300 kronor")).toMatchObject({ minPris: 900, maxPris: 1300 });
    expect(tolkaFraga("shoes under 1,200 SEK").maxPris).toBe(1200);
  });
  it("storlek", () => {
    expect(tolkaFraga("vita sneakers storlek 42").storlek).toBe(42);
    expect(tolkaFraga("kängor stl 42,5").storlek).toBe(42.5);
    expect(tolkaFraga("svarta sneakers i 41").storlek).toBe(41);
  });
  it("en siffra som är ett pris blir inte en storlek", () => expect(tolkaFraga("något för 45 personer").storlek).toBeNull());
  it("stavfel och saknade prickar", () => {
    expect(tolkaFraga("svarta snekers").kategori).toEqual(["sneakers"]);
    expect(tolkaFraga("kangor för sno")).toMatchObject({ kategori: ["kangor"], underlag: ["sno"] });
    expect(tolkaFraga("balerina").kategori).toEqual(["ballerinor"]);
  });
  it("inte svarta", () => expect(tolkaFraga("sneakers, inte svarta")).toMatchObject({ farg: [], inteFarg: ["svart"], kategori: ["sneakers"] }));
  it("engelska", () => expect(tolkaFraga("brown boots for rain and cobblestone")).toMatchObject({ kategori: ["kangor"], vader: ["regn"], underlag: ["kullersten"], farg: ["brun"] }));
  it("mörkt är flera färger", () => {
    expect(tolkaFraga("Något mörkt till kontoret").farg).toEqual(["svart", "marin", "brun"]);
    expect(tolkaFraga("something dark for the office")).toMatchObject({ farg: ["svart", "marin", "brun"], underlag: ["inne"], ord: [] });
    expect(tolkaFraga("mörkblå").farg).toEqual(["marin"]);
  });
  it("obegripligt blir en tom fråga", () => expect(tolkaFraga("asdf qwerty").tom).toBe(true));
  it("vanliga ord misstolkas inte", () => expect(tolkaFraga("jag vill ha en sko som är bra").tom).toBe(true));
});

describe("sok", () => {
  it("bröllopet på gräs ger Kvarter, Torg och Vals", () => expect(namn("Bröllop på gräs i juni. Jag står inte ut i klack. Under 1 500 kronor.").slice(0, 3).sort()).toEqual(["Kvarter", "Torg", "Vals"]));
  it("något vitt till ett bröllop på gräs börjar med den vita", () => expect(namn("Något vitt till ett bröllop på gräs, under 1 500 kronor.")[0]).toBe("Kvarter"));
  it("priset är en gräns, inte ett önskemål", () => expect(namn("känga under 1000 kr")).toEqual([]));
  it("namn på en sko", () => expect(namn("omväg")[0]).toBe("Omväg"));
  it("visar aldrig en storlek som är slut", () => expect(namn("omväg storlek 45")).not.toContain("Omväg"));
  it("berättar varför", () => expect(sok(exempelskor, tolkaFraga("kängor för slask"))[0]?.skal).toEqual(expect.arrayContaining([{ typ: "vader", varde: "slask" }])));
});
