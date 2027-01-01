import { describe, expect, it } from "vitest";
import { antalGanger, behover, dagensPar, gaIn, kostnadPerGang, oppetKop, raknasSomVard, sammanfatta, type Hyllpar, valjPar } from "../src";

const tim = (grader: number[], mm: number[]) => grader.map((grad, i) => ({ tim: 8 + i * 2, grad, mm: mm[i] ?? 0 }));
const sko = (id: string, o: Partial<Hyllpar> = {}): Hyllpar => ({ id, pris: 1200, material: "lader", vader: ["torrt"], burna: [], vardad: null, tillagd: "2026-12-01", ...o });

describe("dagens väder", () => {
  it("säger när regnet börjar", () => expect(sammanfatta(tim([9, 9, 8, 8, 7, 6], [0, 0, 1.2, 2, 1, 0.3]))).toEqual({ lage: "regn", fran: 12, min: 6, max: 9 }));
  it("kallt regn är slask", () => expect(sammanfatta(tim([4, 4, 3, 3, 2, 1], [0, 0, 1, 2, 1, 0.4]))?.lage).toBe("slask"));
  it("snö i minusgrader är minusgrader", () => expect(sammanfatta(tim([-4, -3, -3], [0, 0.5, 0.5]))?.lage).toBe("minusgrader"));
  it("varmt och torrt", () => expect(sammanfatta(tim([18, 22, 25], []))?.lage).toBe("varme"));
  it("natten räknas inte", () => expect(sammanfatta([{ tim: 3, grad: 5, mm: 4 }, { tim: 12, grad: 10, mm: 0 }])).toEqual({ lage: "torrt", fran: null, min: 10, max: 10 }));
  it("utan timmar finns inget svar", () => expect(sammanfatta([])).toBeNull());
});

describe("Skohyllan", () => {
  const burna = (n: number, fran = "2026-01-01") => Array.from({ length: n }, (_, i) => new Date(Date.parse(fran) + i * 86_400_000).toISOString().slice(0, 10));
  it("kostnad per gång", () => {
    expect(kostnadPerGang({ pris: 1199, burna: burna(112) })).toBe(11);
    expect(kostnadPerGang({ pris: 1199, burna: [] })).toBeNull();
    expect(kostnadPerGang({ pris: null, burna: burna(3) })).toBeNull();
  });
  it("läder behöver kräm efter 40 gånger", () => expect(behover(sko("a", { burna: burna(41) }), "2026-12-27")).toBe("kram"));
  it("kängor behöver impregneras efter fyra veckor", () => expect(behover(sko("b", { vader: ["regn"], burna: burna(5, "2026-11-20"), tillagd: "2026-11-20" }), "2026-12-27")).toBe("impregnering"));
  it("nyskötta skor behöver inget", () => expect(behover(sko("c", { vader: ["regn"], burna: burna(60), vardad: "2026-12-20" }), "2026-12-27")).toBeNull());
  it("bara den syssla skon väntar på flyttar vårddagen", () => {
    expect(raknasSomVard("kram", "impregnering")).toBe(false);
    expect(raknasSomVard("impregnering", "impregnering")).toBe(true);
    expect(raknasSomVard("kram", null)).toBe(true);
    expect(raknasSomVard("rengoring", null)).toBe(false);
  });
  it("gummistövlar behöver varken impregnering eller kräm", () => expect(behover(sko("g", { material: "gummi", vader: ["regn", "slask"], burna: burna(60, "2026-09-01"), tillagd: "2026-09-01" }), "2026-12-27")).toBeNull());
  it("skor på väg behöver inget", () => expect(behover(sko("d", { burna: burna(60), paVag: true }), "2026-12-27")).toBeNull());
});

describe("Dagens skor", () => {
  const sneaker = sko("sneaker", { vader: ["torrt", "varme"] });
  const kanga = sko("kanga", { vader: ["regn", "slask", "minusgrader"] });
  it("kängan i regn, sneakern i sol", () => {
    expect(valjPar([sneaker, kanga], "regn", "2026-12-27")?.id).toBe("kanga");
    expect(valjPar([sneaker, kanga], "torrt", "2026-12-27")?.id).toBe("sneaker");
  });
  it("låter gårdagens skor vila", () => expect(valjPar([sko("a", { burna: ["2026-12-26"] }), sko("b", { burna: ["2026-12-20"] })], "torrt", "2026-12-27")?.id).toBe("b"));
  it("paret man tar på sig står kvar resten av dagen", () => {
    const [a, b] = [sko("a"), sko("b")];
    const forst = dagensPar([a, b], "torrt", "2026-12-27")!;
    const efter = [a, b].map((s) => (s.id === forst.id ? { ...s, burna: ["2026-12-27"] } : s));
    expect(dagensPar(efter, "torrt", "2026-12-27")?.id).toBe(forst.id);
    /* Nästa dag, och när vädret blir ett annat, väljs det på nytt. */
    expect(dagensPar(efter, "torrt", "2026-12-28")?.id).not.toBe(forst.id);
    expect(dagensPar([{ ...sneaker, burna: ["2026-12-27"] }, kanga], "slask", "2026-12-27")?.id).toBe("kanga");
  });
  it("säger hellre inget än fel", () => expect(valjPar([sneaker], "slask", "2026-12-27")).toBeNull());
  it("hoppar över skor som inte har kommit", () => expect(valjPar([sko("x", { paVag: true })], "torrt", "2026-12-27")).toBeNull());
});

describe("gånger innan hyllan", () => {
  it("räknas in i antalet och i kostnaden", () => {
    const s = sko("a", { forut: 38, burna: ["2026-12-02", "2026-12-03"] });
    expect(antalGanger(s)).toBe(40);
    expect(kostnadPerGang(s)).toBe(30);
    expect(behover(s, "2026-12-04")).toBe("kram");
  });
  it("räknas inte när skon har skötts om", () => expect(behover(sko("a", { forut: 90, vardad: "2026-12-01", burna: ["2026-12-02"] }), "2026-12-04")).toBeNull());
  it("föreslår aldrig skor som kunden har sagt inte sitter", () => {
    for (const svar of ["for_liten", "for_stor"] as const) expect(valjPar([sko("x", { svar })], "torrt", "2026-12-27")).toBeNull();
    expect(valjPar([sko("x", { svar: "lite_liten" })], "torrt", "2026-12-27")?.id).toBe("x");
  });
  it("sparar skor som går att lämna tillbaka till sist, tills kunden har bestämt sig", () => {
    const ny = sko("ny", { kom: "2026-12-20" });
    const bra = sko("bra", { forut: 150, burna: ["2026-12-26"] });
    expect(valjPar([ny, bra], "torrt", "2026-12-27")?.id).toBe("bra");
    expect(valjPar([ny], "torrt", "2026-12-27")?.id).toBe("ny");
    expect(valjPar([{ ...ny, svar: "perfekt" }, bra], "torrt", "2026-12-27")?.id).toBe("ny");
  });
  it("den mindre slitna väljs när två passar lika bra", () => expect(valjPar([sko("sliten", { forut: 112 }), sko("nyare", { forut: 31 })], "torrt", "2026-12-04")?.id).toBe("nyare"));
});

describe("öppet köp", () => {
  const kom = { kom: "2026-12-10", burna: [] };
  it("trettio dagar från dagen skorna kom, även över nyår", () => expect(oppetKop(kom, "2026-12-28")).toBe("2027-01-09"));
  it("gäller hela sista dagen men inte dagen efter", () => {
    expect(oppetKop(kom, "2027-01-09")).toBe("2027-01-09");
    expect(oppetKop(kom, "2027-01-10")).toBeNull();
  });
  it("sommartiden flyttar inte dagen", () => expect(oppetKop({ kom: "2027-03-10", burna: [] }, "2027-03-11")).toBe("2027-04-09"));
  it("säger inget när skorna har burits, är på väg eller när vi inte vet när de kom", () => {
    expect(oppetKop({ ...kom, burna: ["2026-12-12"] }, "2026-12-28")).toBeNull();
    expect(oppetKop({ ...kom, paVag: true }, "2026-12-28")).toBeNull();
    expect(oppetKop({ burna: [] }, "2026-12-28")).toBeNull();
  });
});

describe("gå in nya skor", () => {
  const sko = { kom: "2026-12-01", burna: [], forut: 0, material: "lader" };
  it("kommer från andra dagen och tre veckor framåt", () => {
    expect(gaIn(sko, "2026-12-02")).toBeNull();
    expect(gaIn(sko, "2026-12-03")).toBe("skinn");
    expect(gaIn(sko, "2026-12-22")).toBe("skinn");
    expect(gaIn(sko, "2026-12-23")).toBeNull();
  });
  it("bara läder och mocka formar sig efter foten", () => {
    expect(gaIn({ ...sko, material: "mocka" }, "2026-12-05")).toBe("skinn");
    for (const material of ["textil", "gummi"]) expect(gaIn({ ...sko, material }, "2026-12-05")).toBe("mjukt");
  });
  it("råder ingen att gå in skor som är för små", () => expect(gaIn({ ...sko, svar: "for_liten" }, "2026-12-05")).toBeNull());
  it("tiger när skorna är på väg, ingångna eller köpta någon annanstans", () => {
    expect(gaIn({ ...sko, paVag: true }, "2026-12-05")).toBeNull();
    expect(gaIn({ ...sko, forut: 10 }, "2026-12-05")).toBeNull();
    expect(gaIn({ ...sko, kom: null }, "2026-12-05")).toBeNull();
  });
});
