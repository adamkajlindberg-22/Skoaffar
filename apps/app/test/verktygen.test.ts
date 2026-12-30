import { domProvrundan, packa, provfragor, provskal, type Fotpar, type Provsvar } from "@kardua/passform";
import { exempelskor } from "@kardua/shopify";
import { texter as delade } from "@kardua/texter";
import { describe, expect, it } from "vitest";
import { fotUrSko, langdrad, mattsatta, sakerhet, skotyper, storleksrader } from "@/lib/fotmatt";
import type { Hyllsko } from "@/lib/kund";
import { lagsko, raknaLagning, skadlista } from "@/lib/lagning";
import { motHyllan } from "@/lib/passa";
import { arKrav, exempelhylla, klarar, somKlarar, tillResa, underlagsval, vaderval } from "@/lib/resa";
import { mattblad, pagolvet, sidlank, skolank } from "@/lib/sajten";
import { antalSteg, arSnorning, ordning } from "@/lib/snorning";

const hyllsko = (over: Partial<Hyllsko> = {}): Hyllsko => ({ id: "a", handle: null, namn: "Sommarskorna", foto: null, eu: null, pris: 1000, material: "lader", vader: ["torrt"], burna: [], forut: 50, vardad: null, paVag: false, tillagd: "2026-10-01", ...over });
const minsko = { sko: null, typ: "sneaker", eu: "", inner: "", satt: "sitter" } as const;

describe("Provrundan", () => {
  it("har en text för varje svar, råd och skäl, på båda språken", () => {
    for (const { provrundan, hyllan } of [delade.sv, delade.en]) {
      for (const [fraga, svar] of Object.entries(provfragor)) for (const s of ["rubrik", "hjalp", ...svar]) expect((provrundan as unknown as Record<string, Record<string, string>>)[fraga]?.[s], `${fraga}.${s}`).toBeTruthy();
      for (const tarna of provfragor.tarna) for (const bredden of provfragor.bredden) for (const vristen of provfragor.vristen) for (const halen of provfragor.halen) for (const snoren of [true, false]) {
        const svar: Provsvar = { tarna, bredden, vristen, halen };
        const dom = domProvrundan(svar, snoren);
        expect((provrundan.dom as Record<string, string>)[dom.rad], dom.rad).toBeTruthy();
        expect((provrundan.varfor as Record<string, string>)[provskal(dom, svar)], provskal(dom, svar)).toBeTruthy();
        expect((hyllan.svar as Record<string, string>)[dom.svar], dom.svar).toBeTruthy();
      }
    }
  });
});

describe("mot skorna på hyllan", () => {
  const omvag = exempelskor.find((s) => s.handle === "omvag")!;
  const kvarter = exempelskor.find((s) => s.handle === "kvarter")!;
  const i43 = kvarter.storlekar.find((s) => s.eu === 43)!;
  it("jämför med innermåttet i butiken när skon kommer därifrån", () => {
    const egen = hyllsko({ handle: "omvag", namn: "Omväg", eu: 42, svar: "perfekt" });
    const inre = omvag.storlekar.find((s) => s.eu === 42)!.matt!.inreLangd;
    expect(motHyllan([egen], exempelskor, kvarter, i43)).toEqual({ namn: "Omväg", eu: 42, svar: "perfekt", mm: Math.round(i43.matt!.inreLangd - inre), raknad: false });
  });
  it("säger till när den egna skon bara är räknad, och tiger om skor utan svar", () => {
    expect(motHyllan([hyllsko({ eu: 42, svar: "perfekt" })], exempelskor, kvarter, i43)?.raknad).toBe(true);
    expect(motHyllan([hyllsko({ eu: 42 }), hyllsko({ svar: "perfekt" }), hyllsko({ eu: 42, svar: "perfekt", paVag: true })], exempelskor, kvarter, i43)).toBeNull();
  });
});

describe("Snörningen", () => {
  it("har en bild och en text för varje steg, på båda språken", async () => {
    const { existsSync, readFileSync } = await import("node:fs" as string);
    const kod = readFileSync(new URL("../src/lib/bilder.ts", import.meta.url), "utf8");
    expect([...ordning].sort()).toEqual(["framfot", "halen", "rak", "stortan", "vanlig", "vrist"]);
    for (const n of ordning) {
      for (const { snorningen } of [delade.sv, delade.en]) {
        const satt = snorningen.satt[n] as Record<string, string>;
        expect(Object.keys(satt).filter((k) => /^\d$/.test(k)).length, n).toBe(antalSteg(n));
      }
      for (let i = 1; i <= antalSteg(n); i++) {
        expect(existsSync(new URL(`../assets/snorning/${n}-${i}.webp`, import.meta.url)), `${n}-${i}`).toBe(true);
        expect(kod).toContain(`snorning/${n}-${i}.webp`);
      }
      expect(kod).not.toContain(`snorning/${n}-${antalSteg(n) + 1}.webp`);
    }
  });
  it("känner bara igen sina egna namn ur en länk", () => {
    expect([arSnorning("halen"), arSnorning("hej"), arSnorning(undefined)]).toEqual([true, false, false]);
  });
});

describe("Packa", () => {
  const hylla = exempelhylla().map((s) => tillResa(s, exempelskor));
  it("vet var butikens skor går, men gissar inte om dina egna", () => {
    const backe = exempelskor.find((s) => s.handle === "backe")!;
    expect(tillResa(hyllsko({ handle: "backe" }), exempelskor).underlag).toEqual(backe.underlag);
    expect(tillResa(hyllsko({ handle: "slutsald", underlag: ["sno"] }), exempelskor).underlag).toEqual(["sno"]);
    expect(tillResa(hyllsko(), exempelskor).underlag).toEqual(["gata"]);
    expect(tillResa(hyllsko({ handle: "slutsald" }), exempelskor).underlag).toEqual(["gata"]);
  });
  it("säger om varje par det som står om skon, och tar med minst en sak", () => {
    for (const v of vaderval) for (const u of underlagsval) {
      const val = packa(hylla, { dagar: 2, vader: [v], underlag: [u] });
      for (const p of val.par) expect(klarar(p, [v, u]).length, `${p.namn} ${v} ${u}`).toBeGreaterThan(0);
    }
    expect(klarar(tillResa(hyllsko(), exempelskor), ["regn", "varme", "gras", "gata"])).toEqual(["varme", "gata"]);
  });
  it("det som saknas på hyllan leder till skor som klarar det", () => {
    for (const x of [...vaderval, ...underlagsval]) {
      expect(arKrav(x)).toBe(true);
      expect(somKlarar(exempelskor, x).length, x).toBeGreaterThan(0);
      expect(somKlarar(exempelskor, x).length, x).toBeLessThan(exempelskor.length + (x === "gata" ? 1 : 0));
    }
    expect([arKrav("hej"), arKrav(undefined)]).toEqual([false, false]);
  });
});

describe("Laga", () => {
  it("räknar på det kunden har skrivit, och inget annat", () => {
    expect(raknaLagning("300", hyllsko())).toEqual({ perGang: 20, ganger: 15, fel: false });
    expect(raknaLagning("1 200 kr", hyllsko())).toMatchObject({ ganger: 60, fel: false });
    expect(raknaLagning("", hyllsko())).toEqual({ perGang: 20, ganger: null, fel: false });
    expect(raknaLagning("billigt", hyllsko())).toMatchObject({ ganger: null, fel: true });
    expect(raknaLagning("300", hyllsko({ pris: null }))).toEqual({ perGang: null, ganger: null, fel: false });
  });
  it("börjar på skon man kom från, annars på en som går att räkna på", () => {
    const [utan, med, vag] = [hyllsko({ id: "utan", pris: null }), hyllsko({ id: "med" }), hyllsko({ id: "vag", paVag: true })];
    expect(lagsko([utan, med], "utan")?.id).toBe("utan");
    expect(lagsko([utan, med])?.id).toBe("med");
    expect(lagsko([vag, utan], "vag")?.id).toBe("utan");
    expect(lagsko([vag])).toBeNull();
  });
  it("har text för varje skada på båda språken", () => {
    for (const { laga } of [delade.sv, delade.en]) expect(Object.keys(laga.skada).sort()).toEqual([...skadlista].sort());
  });
});

describe("Fotpasset från en sko", () => {
  it("räknar hellre från innersulan än från storleken", () => {
    const ur = fotUrSko({ ...minsko, eu: "38", inner: "27,8 cm" });
    const bara = fotUrSko({ ...minsko, inner: "278" });
    expect(ur).toEqual(bara);
    expect(ur.fot?.fel).toBe(4);
    expect(fotUrSko({ ...minsko, eu: "42" }).fot?.fel).toBe(5);
  });
  it("använder innermåttet när skon är köpt här, och då behövs ingen innersula", () => {
    const sko = exempelskor.find((s) => s.storlekar.some((x) => x.matt && x.eu === 42))!;
    const matt = sko.storlekar.find((x) => x.eu === 42)!.matt!.inreLangd;
    const { fot } = fotUrSko({ ...minsko, typ: sko.typ, inner: String(matt) });
    expect(fotUrSko({ ...minsko, sko, eu: "42", inner: "skräp" })).toEqual({ fot: { langd: fot!.langd, fel: 5 }, fel: null });
  });
  it("föreslår bara skor från hyllan som har ett innermått, en gång var", () => {
    const med = exempelskor.find((s) => s.storlekar.some((x) => x.matt))!;
    const utan = { ...med, handle: "utan", storlekar: med.storlekar.map((x) => ({ ...x, matt: null })) };
    const hylla = [hyllsko(), hyllsko({ handle: "utan" }), hyllsko({ handle: med.handle, eu: 41 }), hyllsko({ handle: med.handle, eu: 42 })];
    expect(mattsatta(hylla, [med, utan])).toEqual([{ sko: med, eu: 42 }]);
  });
  it("säger vad som är fel", () => {
    expect(fotUrSko(minsko).fel).toBe("storlek");
    expect(fotUrSko({ ...minsko, eu: "62" }).fel).toBe("storlek");
    expect(fotUrSko({ ...minsko, eu: "42", inner: "12" }).fel).toBe("inner");
  });
  it("ett mått från en sko ser inte ut som ett från linjalen", () => {
    const fot = fotUrSko({ ...minsko, inner: "278" }).fot!;
    expect(sakerhet({ vanster: fot, hoger: fot, metod: "sko" })).toBe("±4 mm, räknat från en sko.");
    expect(langdrad({ vanster: { langd: 265.5, fel: 4 }, hoger: { langd: 265.5, fel: 4 }, metod: "sko" })).toBe("265,5 mm");
    const mattad: Fotpar = { vanster: { langd: 264, fel: 2 }, hoger: { langd: 267, fel: 2 }, metod: "linjal" };
    expect(sakerhet(mattad)).toBe("±2 mm, mätt med linjal.");
    expect(langdrad(mattad)).toBe("Vänster 264 mm, höger 267 mm");
    const rader = storleksrader(mattad);
    expect(rader.map((r) => r.typ)).toEqual(skotyper);
    for (const r of rader) if (r.eu !== null) expect([r.usHerr! - r.uk!, r.usDam! - r.uk!]).toEqual([1, 2.5]);
  });
});

describe("det som bara finns på sajten", () => {
  it("sidorna för frakt och kundservice har samma adress som på sajten", () => {
    expect([sidlank("frakt", "https://exempel.invalid"), sidlank("kundservice", "https://exempel.invalid"), sidlank("frakt", null)]).toEqual(["https://exempel.invalid/sv/frakt-och-retur", "https://exempel.invalid/sv/kundservice", null]);
  });
  const sko = exempelskor.find((s) => s.modell)!;
  it("länkas inte när appen saknar sajtens adress", () => {
    expect([mattblad(null), pagolvet(sko, 42, null)]).toEqual([null, null]);
  });
  it("öppnar rätt sida och storlek när adressen finns", () => {
    expect(mattblad("https://exempel.invalid")).toBe("https://exempel.invalid/matt/mattblad-sv.pdf");
    expect(pagolvet(sko, 42, "https://exempel.invalid")).toBe(`https://exempel.invalid/sv/skor/${sko.kategori}/${sko.handle}?golv=42`);
    expect(skolank(sko, null, "https://exempel.invalid")).toBe(`https://exempel.invalid/sv/skor/${sko.kategori}/${sko.handle}`);
    expect(skolank(sko, 43, "https://exempel.invalid")).toBe(`https://exempel.invalid/sv/skor/${sko.kategori}/${sko.handle}?delad=43`);
    expect(skolank(sko, 43, null)).toBeNull();
    expect(pagolvet({ ...sko, modell: null }, 42, "https://exempel.invalid")).toBeNull();
  });
});
