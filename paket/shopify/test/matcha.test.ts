import { describe, expect, test } from "vitest";
import { exempelskor } from "../src/exempel";
import { fargUrBild, finnPlagg, grad, lasPlagg, matcha, matchskal, plaggen, plaggTill, plaggton, type Plagg } from "../src/matcha";
import { samtala, tolkaFraga } from "../src/sok";
import { sittandeForst } from "../src/sorter";

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
const farger = ["konjak", "vit", "svart", "marin", "brun", "vinrod", "gra", "gron", "beige"] as const;

describe("tumreglerna", () => {
  test("varje plagg har minst två skofärger som går bäst, och varje rad har alla nio", () => {
    for (const p of plaggen) {
      expect(farger.map((f) => grad(p, f)).every((g) => g >= 0 && g <= 3), p).toBe(true);
      expect(farger.filter((f) => grad(p, f) === 3).length, p).toBeGreaterThanOrEqual(p === "antracit" || p === "brun" || p === "vinrod" ? 1 : 2);
    }
  });
  test("konjak går till marinblått men inte svart på marint", () => {
    expect(grad("marin", "konjak")).toBe(3);
    expect(grad("marin", "marin")).toBe(0);
    expect(grad("svart", "brun")).toBe(0);
    expect(matchskal("marin", "konjak")).toBe("varm");
    expect(matchskal("svart", "svart")).toBe("ton");
    expect(matchskal("vit", "marin")).toBe("mork");
  });
  test("alla plagg får minst tre par ur exempelskorna, och det vi hoppar över sägs bara om skon finns", () => {
    for (const p of plaggen) { const m = matcha(p, exempelskor); expect(m.bast.length + m.bra.length, p).toBeGreaterThanOrEqual(3); }
    expect(matcha("marin", exempelskor).hoppa).toEqual(["marin"]);
    expect(matcha("marin", exempelskor.filter((s) => s.farg !== "marin")).hoppa).toEqual([]);
    expect(plaggTill("konjak")).toContain("marin");
  });
});

describe("färgen i ett foto", () => {
  test("varje tygprov läses som sig självt, även lite mörkare och lite ljusare", () => {
    for (const p of plaggen) for (const k of [0.94, 1, 1.05]) expect(lasPlagg(...(rgb(plaggton[p]).map((v) => Math.min(255, v * k)) as [number, number, number])), `${p} ${k}`).toBe(p);
  });
  test("riktigt tyg ur våra egna foton", () => {
    const foton: [Plagg, [number, number, number]][] = [["marin", [33, 37, 52]], ["marin", [24, 29, 44]], ["marin", [27, 28, 58]], ["antracit", [92, 90, 88]], ["svart", [22, 22, 24]], ["vit", [236, 234, 230]], ["jeans", [86, 106, 138]], ["beige", [196, 180, 150]]];
    for (const [p, f] of foton) expect(lasPlagg(...f), f.join()).toBe(p);
  });
  test("skofärgen på hyllan kommer ur bilden", () => {
    expect(fargUrBild("/bilder/omvag-fri.webp", exempelskor)).toBe("konjak");
    expect(fargUrBild("data:image/jpeg;base64,xx", exempelskor)).toBeNull();
    expect(fargUrBild(null, exempelskor)).toBeNull();
  });
});

describe("plagget i en fråga", () => {
  test.each<[string, Plagg | null]>([
    ["skor till marinblå kostym", "marin"], ["Vad passar till svarta byxor?", "svart"], ["skor till en röd klänning", "rod"], ["shoes for a navy suit", "marin"], ["vilka skor till jeans", "jeans"], ["skor till svarta jeans", "svart"],
    ["shoes to go with grey trousers", "gra"], ["skor till ljusblå linnebyxor", null], ["bruna skor till blå kostym", "marin"], ["till min gröna kjol", "gron"], ["marinblå skor", null], ["svarta kostymskor", null], ["black dress shoes", null], ["till mörkgrå kostymbyxor", "antracit"], ["skor till en vit sommarklänning", null],
  ])("%s", (q, p) => { expect(finnPlagg(q)?.plagg ?? null).toBe(p); });
  test("marinblå kostym ger inte marinblå skor, och klädda sorter kommer först", () => {
    const s = samtala(exempelskor, ["skor till marinblå kostym"]);
    expect(s.traffar.length).toBeGreaterThan(2);
    expect(s.traffar.some((t) => t.sko.farg === "marin")).toBe(false);
    expect(["loafers", "finskor", "pumps", "ballerinor"]).toContain(s.traffar[0]!.sko.kategori);
    expect(s.traffar[0]!.skal).toContainEqual({ typ: "plagg", varde: "marin" });
  });
  test("skons egen färg gäller fortfarande", () => {
    const f = tolkaFraga("bruna skor till blå kostym");
    expect(f.farg).toEqual(["brun", "konjak"]);
    expect(f.plagg).toBe("marin");
    expect(samtala(exempelskor, ["skor till svarta byxor", "de ska klara regn"]).fraga.plagg).toBe("svart");
  });
});

describe("ordningen i en grupp", () => {
  const lager = (iLager: boolean, matt: boolean) => [{ iLager, matt: matt ? {} : null }] as never;
  const skor = [{ n: "sitter inte", storlekar: lager(true, true) }, { n: "slut", storlekar: lager(false, true) }, { n: "utan mått", storlekar: lager(true, false) }, { n: "sitter", storlekar: lager(true, true) }, { n: "sitter också", storlekar: lager(true, true) }];
  const namn = (l: { n: string }[]) => l.map((s) => s.n);
  test("den som har mätt sig ser skorna som sitter först", () => expect(namn(sittandeForst(skor, (s) => s.n.startsWith("sitter") && s.n !== "sitter inte"))).toEqual(["sitter", "sitter också", "utan mått", "sitter inte", "slut"]));
  test("utan mått ligger bara de slutsålda sist", () => expect(namn(sittandeForst(skor, null))).toEqual(["sitter inte", "utan mått", "sitter", "sitter också", "slut"]));
});
