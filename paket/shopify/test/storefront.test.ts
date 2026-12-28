import { describe, expect, it, vi } from "vitest";
import { exempelskor } from "../src/exempel";
import { sok, tolkaFraga } from "../src/sok";
import { fraga, hamtaSkor, kopplaFarger, lasProdukt, tillKorg, tillSko, type RaSko } from "../src/storefront";
import { FARGER, lasBeskrivning, lasStorlek, LASTER, MATERIAL, SKOTYPER, UNDERLAG, VADER } from "../src/varden";
// @ts-expect-error provbutiken är vanlig JavaScript
import { sortiment } from "../../../apps/webb/prov/skor.mjs";

const kr = (n: number) => ({ amount: n.toFixed(1), currencyCode: "SEK" });
const bild = (n: string, altText: string | null = null) => ({ url: `https://cdn.shopify.com/${n}.jpg`, altText, width: 2000, height: 2000 });
type Variant = RaSko["variants"]["nodes"][number];
const variant = (storlek: string, mer: Partial<Variant> = {}): Variant => ({ id: `v/${storlek}`, availableForSale: true, price: kr(999), compareAtPrice: null, selectedOptions: [{ name: "Storlek", value: storlek }], ...mer });
const ra = (falt: Record<string, string>, mer: Partial<RaSko> = {}): RaSko => ({
  id: "gid://shopify/Product/1", handle: "prov", title: "Prov", descriptionHtml: "", productType: "", vendor: "Leverantören", featuredImage: bild("a"), images: { nodes: [bild("a")] },
  options: [{ name: "Storlek", optionValues: [{ name: "42" }] }], variants: { nodes: [variant("42")] }, metafields: Object.entries(falt).map(([key, value]) => ({ key, value })), ...mer,
});
const brister = (r: RaSko) => lasProdukt(r, "sv").brister.map((b) => `${b.falt}:${b.slag}`);

describe("skor från Shopify", () => {
  it("hittar aldrig på en uppgift som leverantören inte har lämnat", () => {
    const sko = tillSko(ra({ skotyp: "sneaker" }), "sv")!;
    expect(sko).toMatchObject({ last: null, farg: null, klackMm: null, leveransdagar: null, tillverkare: null, omdomen: null, granser: null, modell: null });
    expect(sko.material).toEqual({ ovandel: null, foder: null, yttersula: null, snoren: null });
    expect(sko.storlekar[0]!.matt).toBeNull();
    expect(sko.rubrik.sv).toBe("Sneaker");
  });
  it("läser det som finns", () => {
    const sko = tillSko(ra({ skotyp: "kanga", last: "bred", klackhojd: "0", leveransdagar: "[4,8]", innermatt: '{"42":{"langd":281,"bredd":102}}', material_ovandel: "lader" }), "sv")!;
    expect(sko).toMatchObject({ kategori: "kangor", last: "bred", klackMm: 0, leveransdagar: [4, 8] });
    expect(sko.storlekar[0]!.matt).toEqual({ eu: 42, inreLangd: 281, inreBredd: 102, kalla: "leverantor" });
    expect(sko.material.ovandel).toBe("lader");
  });
  it.each(["[0,0]", "[8]", "snart", '["4","8"]', "null", "[14,3]", "[4,400]"])("litar inte på leveranstiden %s", (v) => {
    expect(tillSko(ra({ skotyp: "sneaker", leveransdagar: v }), "sv")!.leveransdagar).toBeNull();
    expect(brister(ra({ skotyp: "sneaker", leveransdagar: v }))).toContain("leveransdagar:fel");
  });
  it("visar inte produkter som inte är skor", () => {
    expect(tillSko(ra({}), "sv")).toBeNull();
    expect(brister(ra({}))).toEqual(["skotyp:stopp"]);
  });
  it("visar inte en sko utan storlekar, pris eller bild, och säger varför", () => {
    const utan = (mer: Partial<RaSko>) => { const r = ra({ skotyp: "sneaker" }, mer); return [tillSko(r, "sv"), brister(r).filter((x) => x.endsWith("stopp"))]; };
    expect(utan({ variants: { nodes: [] } })).toEqual([null, ["storlek:stopp"]]);
    expect(utan({ variants: { nodes: [variant("42", { price: kr(0) })] } })).toEqual([null, ["pris:stopp"]]);
    expect(utan({ featuredImage: null, images: { nodes: [] } })).toEqual([null, ["bild:stopp"]]);
  });
  it("utger sig inte för att klara ett krav när uppgiften saknas", () => {
    const okand = tillSko(ra({ skotyp: "sneaker" }), "sv")!;
    for (const q of ["svarta skor", "högst 20 mm klack", "bred läst"]) expect(sok([okand, ...exempelskor], tolkaFraga(q)).map((t) => t.sko.handle)).not.toContain("prov");
  });
});

describe("fält som är ifyllda för hand", () => {
  it("förstår samma sak på engelska och med prickar", () => {
    expect(tillSko(ra({ skotyp: "Känga", last: "Wide", farg: "Cognac", material_ovandel: "Leather", material_foder: "Läder", vader: '["Regn","torrt"]', underlag: '["Gräs"]' }), "sv")).toMatchObject({ typ: "kanga", last: "bred", farg: "konjak", material: { ovandel: "lader", foder: "lader" }, vader: ["regn", "torrt"], underlag: ["gras"] });
  });
  it("gissar inte när ordet kan betyda två saker", () => {
    expect(brister(ra({ skotyp: "Boots" }))).toEqual(["skotyp:stopp"]);
    const r = ra({ skotyp: "sneaker", farg: "Multi", klackhojd: "900", granser: '{"min":3}', tillverkare: '{"namn":"X"}', underlag: "{trasig" });
    expect(tillSko(r, "sv")).toMatchObject({ farg: null, klackMm: null, granser: null, tillverkare: null, underlag: [] });
    expect(brister(r)).toEqual(expect.arrayContaining(["farg:fel", "klackhojd:fel", "granser:fel", "tillverkare:fel", "underlag:fel"]));
  });
  it.each([
    ['{"40":{"langd":26.7}}', "i centimeter"], ["{trasig", "trasig"], ['{"40":{"langd":270},"41":{"langd":265}}', "större storlek som är kortare"], ['{"40":{"langd":270,"bredd":9}}', "omöjlig bredd"], ["[270]", "en lista"],
  ])("litar inte på innermåtten %s (%s)", (innermatt) => {
    const r = ra({ skotyp: "sneaker", innermatt });
    expect(tillSko(r, "sv")!.storlekar[0]!.matt).toBeNull();
    expect(brister(r)).toContain("innermatt:fel");
  });
  it("läser mått som är skrivna som text, och säger vilka storlekar som saknar mått", () => {
    const r = ra({ skotyp: "sneaker", innermatt: '{"EU 42":{"langd":"280","bredd":"101"}}' }, { variants: { nodes: [variant("42"), variant("43")] } });
    expect(tillSko(r, "sv")!.storlekar.map((s) => s.matt?.inreLangd ?? null)).toEqual([280, null]);
    expect(lasProdukt(r, "sv").brister).toContainEqual({ handle: "prov", namn: "Prov", falt: "innermatt", slag: "saknas", varde: "43" });
  });
  it.each([["42", 42], ["42,5", 42.5], ["EU 42.5", 42.5], ["42 (UK 8)", 42], ["42 1/2", 42.5], ["42½", 42.5], ["42 2/3", 42.7], ["EU42", 42], ["EUR 38", 38], ["UK 8", null], ["US 10", null], ["38/39", null], ["38-39", null], ["One size", null], ["M", null], ["142", null], ["27 cm", null]])("läser storleken %s som %s", (text, eu) => expect(lasStorlek(text)).toBe(eu));
  it("gör beskrivningen till ren text med stycken, utan någon HTML kvar", () => {
    expect(lasBeskrivning('<h2>Om skon</h2><p>Mjuk&nbsp;från  början &amp; slitstark.</p><ul><li>Läder</li><li> </li><li><b>Gummisula</b></li></ul><script>alert(1)</script><img src=x onerror="alert(1)">')).toBe("Om skon\nMjuk från början & slitstark.\n– Läder\n– Gummisula");
  });
});

describe("priser", () => {
  const med = (v: Variant[], falt: Record<string, string> = {}) => tillSko(ra({ skotyp: "sneaker", ...falt }, { variants: { nodes: v } }), "sv")!;
  it("visar det lägsta priset som går att köpa, och storlekens eget när det är ett annat", () => {
    const sko = med([variant("41", { price: kr(899), availableForSale: false }), variant("42"), variant("43", { price: kr(1099) })]);
    expect(sko.pris.belopp).toBe(999);
    expect(sko.storlekar.map((s) => s.pris?.belopp ?? null)).toEqual([899, null, 1099]);
  });
  it("visar en sänkning bara med det lägsta priset de senaste 30 dagarna, och bara om det är sänkt mot det", () => {
    const v = [variant("42", { compareAtPrice: kr(1299) })];
    expect(med(v)).toMatchObject({ forePris: null, lagstaPris30: null });
    expect(med(v, { lagsta_pris_30: "999" })).toMatchObject({ forePris: null, lagstaPris30: null });
    expect(med(v, { lagsta_pris_30: "1199" })).toMatchObject({ forePris: { belopp: 1299 }, lagstaPris30: { belopp: 1199 } });
  });
});

describe("färger", () => {
  const flera = ra({ skotyp: "sneaker" }, {
    options: [{ name: "Färg", optionValues: [{ name: "Svart" }, { name: "Off White" }] }, { name: "Storlek", optionValues: [{ name: "41" }, { name: "42" }] }],
    images: { nodes: [bild("a"), bild("svart-2", "Svart, sulan"), bild("vit-2", "off white bakifrån")] },
    variants: { nodes: ["Svart", "Off White"].flatMap((f) => ["41", "42"].map((s) => ({ ...variant(s, { image: bild(f === "Svart" ? "svart" : "vit") }), id: `${f}/${s}`, selectedOptions: [{ name: "Färg", value: f }, { name: "Storlek", value: s }] }))) },
  });
  it("gör varje färg i samma produkt till en egen sko med egna bilder", () => {
    const skor = kopplaFarger(lasProdukt(flera, "sv").skor);
    expect(skor.map((s) => [s.handle, s.farg, s.storlekar.map((x) => x.variantId), s.syskon])).toEqual([
      ["prov--svart", "svart", ["Svart/41", "Svart/42"], ["prov--off-white"]], ["prov--off-white", "vit", ["Off White/41", "Off White/42"], ["prov--svart"]],
    ]);
    expect(skor[1]!.bilder).toMatchObject({ kort: "https://cdn.shopify.com/vit.jpg", nara: [{ src: "https://cdn.shopify.com/vit-2.jpg" }] });
  });
  it("kopplar ihop egna produkter med samma färggrupp", () => {
    const s = kopplaFarger(["a", "b", "c"].map((h) => tillSko(ra({ skotyp: "sneaker", ...(h !== "c" ? { farggrupp: "g" } : {}) }, { handle: h }), "sv")!));
    expect(s.map((x) => x.syskon)).toEqual([["b"], ["a"], []]);
  });
  it("korgens rad leder till rätt färg", () => {
    const rad = { id: "r", quantity: 1, cost: { amountPerQuantity: kr(999) }, merchandise: { id: "x", title: "Svart / 42", availableForSale: false, image: null, selectedOptions: flera.variants.nodes[1]!.selectedOptions, product: { handle: "prov", title: "Prov", productType: "Sneaker", vendor: "L", options: flera.options, metafield: null } } };
    expect(tillKorg({ id: "k", checkoutUrl: "https://x", cost: { subtotalAmount: kr(999) }, lines: { nodes: [rad] } }).rader[0]).toMatchObject({ handle: "prov--svart", eu: 42, slut: true, detalj: { sv: "Sneaker, Svart" } });
  });
});

describe("omdömen", () => {
  it("läses ur Shopifys egna fält och räknas om till fem", () => {
    const betyg = (rating: string, antal: string) => tillSko(ra({ skotyp: "sneaker" }, { betyg: { value: rating }, betygsantal: { value: antal } }), "sv")!.omdomen;
    expect(betyg('{"value":"4.46","scale_min":"1.0","scale_max":"5.0"}', "12")).toEqual({ antal: 12, snitt: 4.5 });
    expect(betyg('{"value":"9","scale_min":"1.0","scale_max":"10.0"}', "3")).toEqual({ antal: 3, snitt: 4.5 });
    expect(betyg('{"value":"4","scale_min":"1.0","scale_max":"5.0"}', "0")).toBeNull();
  });
});

describe("när Shopify krånglar", () => {
  const svar = (status: number, kropp: unknown = {}) => new Response(JSON.stringify(kropp), { status });
  const butik = (f: typeof fetch) => ({ doman: "x", nyckel: "y", fetch: f });
  it("frågar om vid ett tillfälligt fel", async () => {
    const f = vi.fn<typeof fetch>().mockResolvedValueOnce(svar(503)).mockResolvedValueOnce(svar(200, { errors: [{ extensions: { code: "THROTTLED" } }] })).mockResolvedValueOnce(svar(200, { data: { a: 1 } }));
    await expect(fraga(butik(f), "query { a }")).resolves.toEqual({ a: 1 });
    expect(f).toHaveBeenCalledTimes(3);
  });
  it("frågar aldrig om en ändring av korgen, och inte om nyckeln är fel", async () => {
    const nere = vi.fn<typeof fetch>().mockImplementation(async () => svar(503)), fel = vi.fn<typeof fetch>().mockImplementation(async () => svar(401));
    await expect(fraga(butik(nere), "mutation { a }")).rejects.toThrow("503");
    await expect(fraga(butik(fel), "query { a }")).rejects.toThrow("401");
    expect([nere.mock.calls.length, fel.mock.calls.length]).toEqual([1, 1]);
  });
});

describe("provbutikens 240 skor", async () => {
  const produkter = (sortiment() as Record<string, never>[]).map((p) => ({ ...p, images: { nodes: p.images }, variants: { nodes: p.variants } }) as unknown as RaSko);
  const skor = await hamtaSkor({ doman: "x", nyckel: "y", fetch: async () => new Response(JSON.stringify({ data: { products: { nodes: produkter, pageInfo: { hasNextPage: false, endCursor: null } } } })) });
  it("alla som går att sälja kommer med, med värden sidan känner till", () => {
    expect(skor.length).toBeGreaterThan(240);
    const kand = (v: string | null, lista: readonly string[]) => v === null || lista.includes(v);
    for (const s of skor) {
      expect(SKOTYPER).toContain(s.typ);
      expect([kand(s.farg, FARGER), kand(s.last, LASTER), ...Object.values(s.material).map((m) => kand(m, MATERIAL)), ...s.vader.map((v) => kand(v, VADER)), ...s.underlag.map((u) => kand(u, UNDERLAG))], s.handle).not.toContain(false);
      expect(s.bilder.kort && s.pris.belopp > 0 && s.storlekar.length > 0, s.handle).toBe(true);
    }
    expect(new Set(skor.map((s) => s.handle)).size).toBe(skor.length);
  });
  it("produkterna som inte visas har alla ett skäl", () => {
    const stoppade = produkter.map((p) => lasProdukt(p, "sv")).filter((l) => !l.skor.length);
    expect(stoppade.length).toBeGreaterThan(2);
    for (const l of stoppade) expect(l.brister.some((b) => b.slag === "stopp")).toBe(true);
  });
});
