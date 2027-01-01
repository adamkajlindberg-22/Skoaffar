import { describe, expect, it } from "vitest";
import {
  MAX_MATT, MIN_MATT, bastaStorlek, bedom, bedomBredd, bredasteFoten, fotFranSko, granser, inreMatt, jamforSkor,
  luftFramforTan, langstaFoten, raknadLangd, sifferbredd, tolkaBredd, tolkaMatt, utrymme,
  type Fot, type Fotpar, type Skostorlek,
} from "../src/index";

const fot = (langd: number, fel = 2, bredd?: number): Fot => ({ langd, fel, bredd });
const sko = (eu: number, inreLangd = raknadLangd(eu), kalla: Skostorlek["kalla"] = "leverantor", inreBredd?: number): Skostorlek =>
  ({ eu, inreLangd, kalla, inreBredd });
const par = (vanster: number, hoger: number, fel = 2): Fotpar => ({ vanster: fot(vanster, fel), hoger: fot(hoger, fel), metod: "linjal" });
const rad = (fran: number, till: number) => Array.from({ length: till - fran + 1 }, (_, i) => sko(fran + i));

describe("raknadLangd", () => {
  it("ger 280 mm för 42", () => expect(raknadLangd(42)).toBe(280));
  it("ger 240 mm för 36", () => expect(raknadLangd(36)).toBe(240));
  it("klarar halva storlekar", () => expect(raknadLangd(42.5)).toBeCloseTo(283.33, 1));
});

describe("bedom, sneaker mot en fot på 267 mm", () => {
  it("40 klämmer", () => expect(bedom(fot(267), sko(40), "sneaker")).toBe("klammer"));
  it("41 är tajt", () => expect(bedom(fot(267), sko(41), "sneaker")).toBe("tajt"));
  it("42 sitter", () => expect(bedom(fot(267), sko(42), "sneaker")).toBe("sitter"));
  it("43 är rymlig", () => expect(bedom(fot(267), sko(43), "sneaker")).toBe("rymlig"));
  it("44 glappar", () => expect(bedom(fot(267), sko(44), "sneaker")).toBe("glappar"));
});

describe("bedom, exakt på gränserna", () => {
  const f = fot(260);
  it("precis minsta utrymme sitter", () => expect(bedom(f, sko(41, 270), "sneaker")).toBe("sitter"));
  it("precis största utrymme sitter", () => expect(bedom(f, sko(41, 275), "sneaker")).toBe("sitter"));
  it("strax under minsta är tajt", () => expect(bedom(f, sko(41, 269.9), "sneaker")).toBe("tajt"));
  it("fem under minsta är fortfarande tajt", () => expect(bedom(f, sko(41, 265), "sneaker")).toBe("tajt"));
  it("mer än fem under klämmer", () => expect(bedom(f, sko(41, 264.9), "sneaker")).toBe("klammer"));
  it("fem över största är rymlig", () => expect(bedom(f, sko(41, 280), "sneaker")).toBe("rymlig"));
  it("mer än fem över glappar", () => expect(bedom(f, sko(41, 280.1), "sneaker")).toBe("glappar"));
});

describe("bedom, olika skotyper behöver olika luft", () => {
  it.each([
    ["sneaker", 10, 15], ["kanga", 12, 18], ["loafer", 5, 10], ["ballerina", 4, 9], ["pump", 2, 6], ["lopsko", 12, 18],
    ["stovel", 12, 18], ["finsko", 10, 15], ["sandal", 6, 12], ["toffla", 6, 12],
  ] as const)("%s sitter mellan %i och %i mm", (typ, min, max) => {
    expect(utrymme[typ]).toEqual([min, max]);
    expect(bedom(fot(250), sko(40, 250 + min), typ)).toBe("sitter");
    expect(bedom(fot(250), sko(40, 250 + max), typ)).toBe("sitter");
    expect(bedom(fot(250), sko(40, 250 + min - 1), typ)).toBe("tajt");
    expect(bedom(fot(250), sko(40, 250 + max + 1), typ)).toBe("rymlig");
  });
  it("samma sko kan sitta som ballerina men vara tajt som känga", () => {
    expect(bedom(fot(250), sko(39, 257), "ballerina")).toBe("sitter");
    expect(bedom(fot(250), sko(39, 257), "kanga")).toBe("tajt");
  });
});

describe("luft och längsta foten", () => {
  it("räknar luften i hela millimeter", () => expect(luftFramforTan(fot(267), sko(41))).toBe(6));
  it("avrundas åt samma håll som domen, så att siffran aldrig säger emot den", () => {
    const [f, g] = [fot(260), utrymme.sneaker];
    for (let l = 255; l <= 290; l += 0.1) {
      const dom = bedom(f, sko(41, l), "sneaker"), visad = luftFramforTan(f, sko(41, l), g);
      expect(visad >= g[0] && visad <= g[1], `${l.toFixed(1)} mm`).toBe(dom === "sitter");
    }
  });
  it("ger noll luft som noll, inte minus noll", () => expect(Object.is(luftFramforTan(fot(280), sko(42)), 0)).toBe(true));
  it("kan bli negativ när skon är kortare än foten", () => expect(luftFramforTan(fot(285), sko(42))).toBe(-5));
  it("väljer höger när den är längst", () => expect(langstaFoten(par(264, 267))).toMatchObject({ sida: "hoger", fot: { langd: 267 }, skillnad: 3 }));
  it("väljer vänster när den är längst", () => expect(langstaFoten(par(270, 265)).sida).toBe("vanster"));
  it("säger lika när fötterna är lika långa", () => expect(langstaFoten(par(260, 260)).sida).toBe("lika"));
  it("föreslår inlägg när skillnaden är över 5 mm", () => {
    expect(langstaFoten(par(260, 266)).inlagg).toBe("vanster");
    expect(langstaFoten(par(266, 260)).inlagg).toBe("hoger");
  });
  it("föreslår inget inlägg vid exakt 5 mm", () => expect(langstaFoten(par(260, 265)).inlagg).toBeNull());
});

describe("bastaStorlek", () => {
  it("väljer 42 för 264/267 i sneaker", () => {
    const b = bastaStorlek(par(264, 267), rad(39, 46), "sneaker");
    expect(b?.storlek.eu).toBe(42);
    expect(b?.passning).toBe("sitter");
    expect(b?.luft).toBe(13);
    expect(b?.sida).toBe("hoger");
  });
  it("väljer 41 för samma fot i ballerina", () => expect(bastaStorlek(par(264, 267), rad(36, 43), "ballerina")?.storlek.eu).toBe(41));
  it("räknar på längsta foten, inte snittet", () => expect(bastaStorlek(par(250, 267), rad(38, 46), "sneaker")?.storlek.eu).toBe(42));
  it("visar bara en storlek när mätfelet ryms", () => {
    const b = bastaStorlek(par(267, 267, 1), rad(39, 46), "sneaker");
    expect(b?.alternativ).toBeNull();
  });
  it("visar två storlekar när mätfelet är större än avståndet till nästa nivå", () => {
    const b = bastaStorlek(par(267, 267, 5), rad(39, 46), "sneaker");
    expect(b?.storlek.eu).toBe(42);
    expect(b?.alternativ?.eu).toBe(43);
    expect(b?.osaker).toBe(true);
  });
  it("föreslår mindre som alternativ när luften ligger nära maxgränsen", () => {
    const b = bastaStorlek(par(265.5, 265.5, 3), rad(39, 46), "sneaker");
    expect(b?.storlek.eu).toBe(42);
    expect(b?.alternativ?.eu).toBe(41);
  });
  it("ger null när inget sitter", () => expect(bastaStorlek(par(320, 320), rad(36, 41), "sneaker")).toBeNull());
  it("ger null utan storlekar", () => expect(bastaStorlek(par(260, 260), [], "sneaker")).toBeNull());
  it("föredrar den som ligger närmast mitten när två storlekar sitter", () => {
    const b = bastaStorlek(par(260, 260), [sko(41, 271), sko(41.5, 272.5), sko(42, 274.8)], "sneaker");
    expect(b?.storlek.eu).toBe(41.5);
  });
  it("bryr sig inte om ordningen på storlekarna", () => {
    const b = bastaStorlek(par(264, 267), rad(39, 46).reverse(), "sneaker");
    expect(b?.storlek.eu).toBe(42);
  });
  it("berättar varifrån måttet kommer", () => {
    expect(bastaStorlek(par(267, 267), [sko(42, 280, "raknad")], "sneaker")?.storlek.kalla).toBe("raknad");
  });
});

describe("bredd", () => {
  it("döms inte utan uppmätt fotbredd", () => expect(bedomBredd(fot(267), sko(42, 280, "leverantor", 102), "sneaker")).toBeNull());
  it("döms på den bredaste foten, även när den är kortare", () => {
    const par = (v?: number, h?: number) => ({ vanster: fot(264, 2, v), hoger: fot(267, 2, h), metod: "linjal" as const });
    expect(bredasteFoten(par(104, 98)).bredd).toBe(104);
    expect(bredasteFoten(par(98, 104)).bredd).toBe(104);
    expect(bredasteFoten(par(undefined, 98)).bredd).toBe(98);
    expect(bredasteFoten(par(98, undefined)).bredd).toBe(98);
  });
  it("döms inte utan skons bredd", () => expect(bedomBredd(fot(267, 2, 100), sko(42), "sneaker")).toBeNull());
  it("döms inte när skons mått bara är uträknade", () => expect(bedomBredd(fot(267, 2, 100), sko(42, 280, "raknad", 102), "sneaker")).toBeNull());
  it("smal sko mot bred fot blir smal", () => expect(bedomBredd(fot(267, 2, 108), sko(42, 280, "leverantor", 98), "sneaker")).toBe("smal"));
  it("lagom bredd", () => expect(bedomBredd(fot(267, 2, 100), sko(42, 280, "leverantor", 101), "sneaker")).toBe("lagom"));
  it("bred sko mot smal fot blir bred", () => expect(bedomBredd(fot(267, 2, 90), sko(42, 280, "leverantor", 104), "sneaker")).toBe("bred"));
});

describe("svaren efter köp flyttar gränserna", () => {
  const svar = (n: number, s: "for_liten" | "lite_liten" | "perfekt" | "lite_stor" | "for_stor") => Array.from({ length: n }, () => s);
  it("rör inget under 20 svar", () => expect(granser("sneaker", svar(19, "for_liten"))).toEqual([10, 15]));
  it("kräver mer luft när många tyckt att skon var liten", () => {
    const [min, max] = granser("sneaker", svar(20, "for_liten"));
    expect(min).toBeGreaterThan(10);
    expect(max).toBeGreaterThan(15);
  });
  it("kräver mindre luft när många tyckt att skon var stor", () => expect(granser("sneaker", svar(30, "for_stor"))[0]).toBeLessThan(10));
  it("rör inget när svaren tar ut varandra", () => expect(granser("sneaker", [...svar(10, "lite_liten"), ...svar(10, "lite_stor")])).toEqual([10, 15]));
  it("flyttar aldrig mer än 5 mm", () => {
    expect(granser("sneaker", svar(500, "for_liten"))).toEqual([15, 20]);
    expect(granser("pump", svar(500, "for_stor"))[0]).toBeGreaterThanOrEqual(0);
  });
  it("påverkar domen för just den skon", () => {
    expect(bedom(fot(267), sko(42), "sneaker")).toBe("sitter");
    expect(bedom(fot(267), sko(42), "sneaker", granser("sneaker", svar(40, "for_liten")))).toBe("tajt");
  });
});

describe("fotpass från en sko som redan sitter", () => {
  it("räknar baklänges från en sneaker i 42", () => {
    const f = fotFranSko(42, "sneaker", "sitter");
    expect(f.langd).toBeCloseTo(267.5, 0);
    expect(f.fel).toBeGreaterThanOrEqual(5);
  });
  it("en tajt sko betyder längre fot", () => expect(fotFranSko(42, "sneaker", "tajt").langd).toBeGreaterThan(fotFranSko(42, "sneaker", "sitter").langd));
  it("en rymlig sko betyder kortare fot", () => expect(fotFranSko(42, "sneaker", "rymlig").langd).toBeLessThan(fotFranSko(42, "sneaker", "sitter").langd));
  it("leder tillbaka till samma storlek", () => {
    const f = fotFranSko(42, "sneaker", "sitter");
    expect(bastaStorlek({ vanster: f, hoger: f, metod: "sko" }, rad(39, 46), "sneaker")?.storlek.eu).toBe(42);
  });
});

describe("tolkaMatt", () => {
  it.each([["267", 267], [" 267 mm", 267], ["26,7", 267], ["26.7 cm", 267], ["26 cm", 260], ["200", MIN_MATT], ["330", MAX_MATT]])("läser %s", (text, mm) =>
    expect(tolkaMatt(text)).toEqual({ ok: true, mm }));
  it.each([["", "tomt"], ["hej", "tomt"], ["199", "for_kort"], ["331", "for_langt"], ["42", "storlek"], ["38,5", "storlek"]])("säger ifrån om %s", (text, fel) =>
    expect(tolkaMatt(text)).toEqual({ ok: false, fel }));
});

describe("jämför och övrigt", () => {
  it("räknar skillnaden mellan två skor i millimeter", () => {
    const s = jamforSkor(sko(42, 280, "leverantor", 102), sko(42, 276, "leverantor", 98));
    expect(s).toEqual({ langd: 4, bredd: 4 });
  });
  it("säger inget om bredd när den saknas", () => expect(jamforSkor(sko(42), sko(43)).bredd).toBeNull());
  it("ger uträknat innermått när leverantörens saknas", () => expect(inreMatt(42)).toEqual({ eu: 42, inreLangd: 280, kalla: "raknad" }));
  it("behåller leverantörens innermått", () => expect(inreMatt(42, 278)).toEqual({ eu: 42, inreLangd: 278, kalla: "leverantor" }));
  it("siffran är lika bred som skon", () => {
    expect(sifferbredd("smal")).toBe(80);
    expect(sifferbredd("normal")).toBe(100);
    expect(sifferbredd("bred")).toBe(125);
  });
});

describe("tolkaBredd", () => {
  it.each([["98", 98], ["98 mm", 98], ["9,8", 98], ["9.8 cm", 98], ["60", 60], ["140", 140]])("läser %s", (text, mm) =>
    expect(tolkaBredd(text)).toEqual({ ok: true, mm }));
  it.each(["", "   "])("tomt är tillåtet (%j)", (text) => expect(tolkaBredd(text)).toEqual({ ok: true, mm: null }));
  it.each(["59", "141", "264", "bred", "42"])("säger nej till %s", (text) => expect(tolkaBredd(text)).toEqual({ ok: false, fel: "bredd" }));
});
