import { describe, expect, it } from "vitest";
import { fotFranInnersula, gangerForLagning, halen, iAndraLander, iCentimeter, inreMatt, packa, snorningar, spar, bedom, harSnoren, utrymme, type Hyllpar, type Skotyp, type Snorning, storleksskal } from "../src";

describe("storlekar i andra länder", () => {
  it("följer de vanliga tabellerna för EU, UK och US", () => {
    expect(iAndraLander(42)).toEqual({ uk: 8, usHerr: 9, usDam: 10.5 });
    expect(iAndraLander(43)).toEqual({ uk: 9, usHerr: 10, usDam: 11.5 });
    expect(iAndraLander(38)).toEqual({ uk: 5, usHerr: 6, usDam: 7.5 });
  });
  it("ger alltid hela eller halva storlekar, och aldrig en mindre för en större sko", () => {
    let forra = -Infinity;
    for (let eu = 34; eu <= 50; eu += 0.5) {
      const { uk, usHerr, usDam } = iAndraLander(eu);
      for (const x of [uk, usHerr, usDam]) expect(Number.isInteger(x * 2)).toBe(true);
      expect(uk).toBeGreaterThanOrEqual(forra);
      forra = uk;
    }
  });
  it("centimeter är fotens längd, avrundad uppåt till närmaste halva", () => {
    expect(iCentimeter(267)).toBe(27);
    expect(iCentimeter(265)).toBe(26.5);
    expect(iCentimeter(241)).toBe(24.5);
  });
});

describe("mäta innersulan i en sko man redan har", () => {
  it("drar av luften som skotypen ska ha", () => {
    expect(fotFranInnersula(280, "sneaker", "sitter").langd).toBe(267.5);
    expect(fotFranInnersula(280, "ballerina", "sitter").langd).toBe(273.5);
  });
  it("en tajt sko betyder en längre fot än en rymlig", () => {
    expect(fotFranInnersula(280, "sneaker", "tajt").langd).toBeGreaterThan(fotFranInnersula(280, "sneaker", "rymlig").langd);
  });
  it("är säkrare än att gå på siffran i skon, men osäkrare än linjalen", () => {
    expect(fotFranInnersula(280, "sneaker", "sitter").fel).toBe(4);
  });
  it("skon man utgick från sitter också enligt vår egen dom", () => {
    for (const typ of Object.keys(utrymme) as Skotyp[]) expect(bedom(fotFranInnersula(280, typ, "sitter"), inreMatt(42, 280), typ)).toBe("sitter");
  });
});

describe("snörningarna", () => {
  const alla = Object.entries(snorningar) as [string, Snorning][];
  it.each(alla)("%s använder varje hål högst en gång och slutar överst på båda sidor", (_, s) => {
    const hal = halen(s);
    expect(new Set(hal).size).toBe(hal.length);
    expect(s.andar.map((a) => a.at(-1)![0].slice(1)).sort()).toEqual(["6", "6"]);
    expect(new Set(s.andar.map((a) => a.at(-1)![0][0])).size).toBe(2);
  });
  it.each(alla)("%s hänger ihop: snöret är ovanpå precis när det kom upp ur hålet", (_, s) => {
    for (const d of spar(s)) expect(typeof d.synligFran).toBe("boolean");
    expect(spar(s).length).toBe(1 + s.andar.reduce((n, a) => n + a.length, 0));
  });
  const korsar = (s: Snorning, rad: number) => spar(s).some((d) => d.fran[0] !== d.till[0] && Math.min(+d.fran[1]!, +d.till[1]!) <= rad && Math.max(+d.fran[1]!, +d.till[1]!) >= rad + 1);
  it("fönstret lämnar vristen fri", () => {
    expect(korsar(snorningar.vrist, 2)).toBe(false);
    expect(korsar(snorningar.vanlig, 2)).toBe(true);
  });
  it("trång framfot: inget korsar över de två nedersta paren", () => {
    expect(korsar(snorningar.framfot, 0)).toBe(false);
    expect(korsar(snorningar.framfot, 1)).toBe(false);
  });
  it("rak snörning har inga sneda drag som syns", () => {
    for (const d of spar(snorningar.rak)) if (d.synligFran && d.synligTill) expect(d.fran[1]).toBe(d.till[1]);
  });
  it("tålyftet drar stortåns hål rakt till toppen på andra sidan", () => {
    expect(snorningar.stortan.andar[0]).toEqual([["h6", "upp"]]);
  });
  it("hälen låses med en ögla på varje sida", () => {
    expect(snorningar.halen.oglor).toBe(true);
    for (const a of snorningar.halen.andar) { const [x, y] = a.slice(-2); expect(x![0][0]).toBe(y![0][0]); expect(y![1]).toBe("ner"); }
  });
});

const par = (id: string, vader: string[], underlag: string[], over: Partial<Hyllpar> = {}) => ({ id, pris: 1000, material: "lader", vader, underlag, burna: ["2026-12-01"], vardad: "2026-12-01", tillagd: "2026-10-01", ...over });
describe("packa för resan", () => {
  const sneaker = par("sneaker", ["torrt", "varme"], ["gata", "kullersten"]);
  const kanga = par("kanga", ["regn", "slask", "minusgrader"], ["gata", "sno", "gras"]);
  const fin = par("fin", ["torrt"], ["inne"]);
  const hylla = [sneaker, kanga, fin];
  it("tar hellre kängan än sandalen när det blir kallt och inget klarar kylan", () => {
    const sandal = par("sandal", ["torrt", "varme"], ["gata"]);
    const boots = par("boots", ["torrt", "regn"], ["gata"], { burna: ["2026-12-01", "2026-12-02"] });
    for (const hylla of [[sandal, boots], [boots, sandal]]) {
      const r = packa(hylla, { dagar: 2, vader: ["torrt", "minusgrader"], underlag: ["gata"] });
      expect(r.par.map((p) => p.id)).toEqual(["boots"]);
      expect(r.saknas.vader).toEqual(["minusgrader"]);
    }
  });
  it("tar så få par som möjligt", () => {
    expect(packa(hylla, { dagar: 1, vader: ["regn"], underlag: ["gata"] }).par.map((p) => p.id)).toEqual(["kanga"]);
  });
  it("ett par till festen följer bara med när det behövs", () => {
    expect(packa(hylla, { dagar: 1, vader: ["torrt"], underlag: ["gata"] }).par.map((p) => p.id)).toEqual(["sneaker"]);
    expect(packa(hylla, { dagar: 1, vader: ["torrt"], underlag: ["gata", "inne"] }).par.map((p) => p.id).sort()).toEqual(["fin", "sneaker"]);
  });
  it("säger vad som saknas i stället för att låtsas", () => {
    const r = packa([sneaker], { dagar: 2, vader: ["torrt", "minusgrader"], underlag: ["sno"] });
    expect(r.par.map((p) => p.id)).toEqual(["sneaker"]);
    expect(r.saknas).toEqual({ vader: ["minusgrader"], underlag: ["sno"] });
  });
  it("tre dagar eller mer: ett par till att byta med, så att lädret får vila", () => {
    const r = packa([sneaker, par("extra", ["torrt"], ["gata"]), kanga], { dagar: 4, vader: ["torrt"], underlag: ["gata"] });
    expect(r.par.map((p) => p.id)).toEqual(expect.arrayContaining(["sneaker", "extra"]));
    expect(r.byte).toBe("extra");
  });
  it("byter hellre inte alls än med ett par som inte passar", () => {
    const r = packa([sneaker, kanga], { dagar: 5, vader: ["torrt"], underlag: ["kullersten"] });
    expect(r.par.map((p) => p.id)).toEqual(["sneaker"]);
    expect(r.byte).toBeNull();
  });
  it("tre par räcker alltid, och skor på väg följer inte med", () => {
    const mycket = [sneaker, kanga, fin, par("extra", ["torrt"], ["gata"])];
    expect(packa(mycket, { dagar: 9, vader: ["torrt", "regn"], underlag: ["gata", "inne", "sno"] }).par.length).toBeLessThanOrEqual(3);
    expect(packa([par("trang", ["regn"], ["gata"], { svar: "for_liten" })], { dagar: 1, vader: ["regn"], underlag: [] }).par).toEqual([]);
    expect(packa([par("nya", ["regn"], ["gata"], { paVag: true })], { dagar: 1, vader: ["regn"], underlag: [] }).par).toEqual([]);
  });
  it("tomma önskemål och tom hylla går bra", () => {
    expect(packa([], { dagar: 3, vader: ["regn"], underlag: [] })).toEqual({ par: [], byte: null, saknas: { vader: ["regn"], underlag: [] } });
    expect(packa(hylla, { dagar: 1, vader: [], underlag: [] }).saknas).toEqual({ vader: [], underlag: [] });
  });
});

describe("är lagningen värd det?", () => {
  it("jämför med vad skorna har kostat per gång hittills", () => {
    expect(gangerForLagning(400, { pris: 1200, burna: [], forut: 48 })).toBe(16);
    expect(gangerForLagning(350, { pris: 1000, burna: ["2026-12-01"], forut: 9 })).toBe(4);
  });
  it("säger inget när uppgifterna saknas", () => {
    expect(gangerForLagning(400, { pris: null, burna: [], forut: 48 })).toBeNull();
    expect(gangerForLagning(400, { pris: 1200, burna: [], forut: 0 })).toBeNull();
    expect(gangerForLagning(0, { pris: 1200, burna: [], forut: 5 })).toBeNull();
  });
});

describe("sorterna", () => {
  it("vet vilka som brukar ha snören", () => {
    const alla = Object.keys(utrymme) as Skotyp[];
    expect(alla.filter(harSnoren).sort()).toEqual(["finsko", "kanga", "lopsko", "sneaker"]);
    expect(alla).toHaveLength(10);
  });
});

describe("varför en annan storlek", () => {
  it("säger inget när storleken är den vanliga", () => { for (const t of ["sneaker", "pump", "kanga"] as const) expect(storleksskal(42, inreMatt(42, 270), t)).toBeNull(); });
  it("sorter som sitter närmare foten ger en mindre storlek", () => { for (const t of ["loafer", "ballerina", "pump"] as const) expect(storleksskal(42, inreMatt(41, 273), t)).toBe("tatt"); });
  it("skor som är korta eller långa inuti får skulden själva", () => {
    expect(storleksskal(42, inreMatt(43, 280), "kanga")).toBe("kort");
    expect(storleksskal(42, inreMatt(41, 279), "sneaker")).toBe("lang");
  });
  it("kängor med vanlig längd behöver mer plats framför tårna", () => expect(storleksskal(42, inreMatt(43, 287), "kanga")).toBe("rymd"));
  it("gissar aldrig en förklaring som inte stämmer med måttet", () => { expect(storleksskal(42, inreMatt(43, 290), "sneaker")).toBeNull(); expect(storleksskal(42, inreMatt(41, 273), "finsko")).toBeNull(); });
});
