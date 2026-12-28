import { describe, expect, it } from "vitest";
import { exempelskor, saknadLast, sok, tolkaFraga, tolkaSamtal } from "../src";

const namn = (fraga: string) => sok(exempelskor, tolkaFraga(fraga)).map((t) => t.sko.namn);

describe("tolkaFraga", () => {
  it("förstår en hel mening", () => {
    const f = tolkaFraga("Bröllop på gräs i juni. Jag står inte ut i klack. Under 1 500 kronor.");
    expect(f).toMatchObject({ underlag: ["gras"], vader: ["varme"], maxPris: 1500, maxKlack: 30 });
  });
  it("priser på flera sätt", () => {
    expect(tolkaFraga("max 1200 kr").maxPris).toBe(1200);
    expect(tolkaFraga("högst 1.300:-").maxPris).toBe(1300);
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

describe("breda och smala fötter", () => {
  const namn = (q: string) => sok(exempelskor, tolkaFraga(q)).map((t) => t.sko.handle);
  it("den som ber om bred läst får bara breda, när det finns någon", () => {
    expect(namn("Skor för regn och slask, breda fötter, under 2000 kronor")).toEqual(["trapp"]);
    expect(namn("breda fötter regn")).toEqual(["trapp"]);
  });
  it("annars visas de närmaste, och sidan får veta att lästen saknas", () => {
    const f = tolkaFraga("breda ballerinor");
    const skor = sok(exempelskor, f).map((t) => t.sko);
    expect(skor.length).toBeGreaterThan(0);
    expect(saknadLast(f, skor)).toBe(skor.some((s) => s.last === "bred") ? null : "bred");
    expect(saknadLast(tolkaFraga("breda sneakers"), exempelskor)).toBeNull();
    expect(saknadLast(tolkaFraga("svarta sneakers"), exempelskor)).toBeNull();
  });
});

describe("sammansatta ord", () => {
  it("delas när vi kan den första delen", () => {
    expect(tolkaFraga("regnskor").vader).toEqual(["regn"]);
    expect(tolkaFraga("sommarskor").vader).toEqual(["varme"]);
    expect(tolkaFraga("kontorsskor").underlag).toEqual(["inne"]);
    expect(tolkaFraga("bröllopsskor").fint).toBe(true);
    expect(tolkaFraga("regnstövlar")).toMatchObject({ vader: ["regn"], kategori: ["kangor"] });
    expect(tolkaFraga("vinterskor").kategori).toEqual(["kangor"]);
  });
  it("och låter bli annars", () => expect(tolkaFraga("barnskor")).toMatchObject({ tom: true }));
});

describe("väder är ett krav", () => {
  it("regn och slask ger bara skor som klarar båda", () => {
    const traffar = sok(exempelskor, tolkaFraga("Jag går till jobbet i regn och slask varje dag."));
    expect(traffar.length).toBeGreaterThan(0);
    for (const t of traffar) expect(t.sko.vader).toEqual(expect.arrayContaining(["regn", "slask"]));
  });
  it("en sko för torrt väder föreslås aldrig för minusgrader", () => {
    for (const t of sok(exempelskor, tolkaFraga("skor för minusgrader"))) expect(t.sko.vader).toContain("minusgrader");
  });
});

describe("tolkaSamtal", () => {
  const samtal = (...t: string[]) => sok(exempelskor, tolkaSamtal(t)).map((x) => x.sko.namn);
  it("en ny färg ersätter den gamla", () => expect(samtal("Svarta sneakers", "Samma, men i vit")).toEqual(["Kvarter"]));
  it("minns vad det var för sorts sko", () => expect(tolkaSamtal(["Kängor i 42", "Finns de i svart?"])).toMatchObject({ kategori: ["kangor"], storlek: 42, farg: ["svart"] }));
  it("väder läggs till det som redan sagts", () => expect(samtal("Sneakers till kontoret", "De ska klara regn")).toEqual(["Sent"]));
  it("billigare än är strängt, även med hårt blanksteg och på engelska", () => {
    expect(tolkaSamtal(["Något till en middag", "Billigare än 1\u00a0199 kr"]).maxPris).toBe(1198);
    expect(tolkaFraga("Cheaper than SEK 1,199").maxPris).toBe(1198);
  });
  it("en enda fråga blir samma sak som förut", () => expect(tolkaSamtal(["Kängor för slask"])).toEqual(tolkaFraga("Kängor för slask")));
});
