import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { hamtaSkor, tillKorg, tillSko } from "../src/storefront";
import { faltdefinitioner, METAFALT, provskor, tillProdukt, upplagg } from "../src/upplagg";

type Ra = Parameters<typeof tillSko>[0];
type Produkt = ReturnType<typeof tillProdukt>;

/** Så svarar Storefront API när produkten har lagts in. Bilderna får en adress hos Shopify. */
function somButiken(p: Produkt): Ra {
  const bild = (fil: string) => `https://cdn.shopify.com/${fil}`;
  const pris = { amount: p.input.variants[0]!.price, currencyCode: "SEK" };
  return {
    id: `gid://shopify/Product/${p.input.handle}`, handle: p.input.handle, title: p.input.title, descriptionHtml: p.input.descriptionHtml,
    productType: p.input.productType, vendor: p.input.vendor,
    featuredImage: { url: bild(p.bilder[0]!.fil), altText: p.bilder[0]!.alt }, images: { nodes: p.bilder.map((b) => ({ url: bild(b.fil), altText: b.alt })) },
    options: [{ name: "Storlek", optionValues: p.input.productOptions[0]!.values }],
    variants: { nodes: p.input.variants.map((v) => ({ id: `variant/${v.optionValues[0]!.name}`, availableForSale: !v.inventoryItem.tracked, price: pris, compareAtPrice: null, selectedOptions: [{ name: v.optionValues[0]!.optionName, value: v.optionValues[0]!.name }] })) },
    metafields: [
      ...p.input.metafields.map((m) => ({ key: m.key, value: m.value, reference: null })),
      ...p.lampbilder.map((b) => ({ key: b.key, value: "gid://shopify/MediaImage/1", reference: { image: { url: bild(b.fil), altText: null } } })),
    ],
  };
}

describe("exempelskor till Shopify", () => {
  it("är några få och visar både en sko med lampa och en utan innermått", () => {
    expect(provskor.map((s) => s.handle)).toEqual(["omvag", "backe", "torg", "trapp"]);
    expect(provskor.some((s) => s.storlekar.every((x) => x.matt === null))).toBe(true);
  });

  it.each(provskor.map((s) => [s.namn, s] as const))("%s kommer tillbaka likadan ur Shopify", (_, sko) => {
    const ut = tillSko(somButiken(tillProdukt(sko)), "sv")!;
    expect(ut).toMatchObject({
      namn: sko.namn, kategori: sko.kategori, typ: sko.typ, last: sko.last, farg: sko.farg, pris: sko.pris, forePris: null, material: sko.material,
      underlag: sko.underlag, vader: sko.vader, klackMm: sko.klackMm, leveransdagar: sko.leveransdagar, skovard: sko.skovard, tillverkare: null, ansvarigEu: null, omdomen: null,
    });
    expect(ut.rubrik.sv).toBe(sko.rubrik.sv);
    expect(ut.beskrivning.sv).toBe(sko.beskrivning.sv);
    expect(ut.storlekar.map(({ eu, iLager, matt }) => ({ eu, iLager, matt }))).toEqual(sko.storlekar.map(({ eu, iLager, matt }) => ({ eu, iLager, matt })));
  });

  it("är alltid utkast, märkta som exempel och utan påhittat lagersaldo", () => {
    for (const { input } of provskor.map(tillProdukt)) {
      expect(input.status).toBe("DRAFT");
      expect(input.handle).toMatch(/^exempel-/);
      expect(input.vendor).toBe("Exempel");
      expect(input.metafields).toContainEqual({ namespace: "kardua", key: "exempel", type: "boolean", value: "true" });
      expect(JSON.stringify(input)).not.toContain("inventoryQuantities");
    }
  });

  it("får lampans två bilder ur Shopifys filer", () => {
    const ut = tillSko(somButiken(tillProdukt(provskor[0]!)), "sv")!;
    expect(ut.bilder).toMatchObject({ dag: "https://cdn.shopify.com/omvag-dag.webp", rontgen: "https://cdn.shopify.com/omvag-rontgen.webp" });
    expect(tillProdukt(provskor[1]!).lampbilder).toEqual([]);
  });

  it("använder bara bilder som redan finns", () => {
    for (const p of provskor.map(tillProdukt)) for (const b of [...p.bilder, ...p.lampbilder]) expect(existsSync(new URL(`../../../apps/webb/public/bilder/${b.fil}`, import.meta.url)), b.fil).toBe(true);
  });

  it("definierar varje fält som sajten läser, och inget annat", () => {
    expect(faltdefinitioner.map((d) => d.key).sort()).toEqual([...METAFALT, "for_material"].sort());
    for (const d of faltdefinitioner) expect(d).toMatchObject({ namespace: "kardua", ownerType: "PRODUCT", access: { storefront: "PUBLIC_READ" } });
  });

  it("skickar bara värden som fältens listor tillåter", () => {
    for (const { input } of provskor.map(tillProdukt)) for (const m of input.metafields) {
      const def = faltdefinitioner.find((d) => d.key === m.key)!;
      expect(m.type).toBe(def.type);
      const val = def.validations?.find((v) => v.name === "choices");
      if (val) expect(JSON.parse(val.value)).toEqual(expect.arrayContaining(m.type.startsWith("list.") ? JSON.parse(m.value) : [m.value]));
    }
  });

  it("har samma innehåll i filen som skickas till Shopify", () => expect(`${JSON.stringify(upplagg, null, 2)}\n`).toMatchFileSnapshot("../upplagg.json"));
});

describe("exempel som ligger i Shopify", () => {
  const korg = (exempel: string | null) => ({
    id: "korg", checkoutUrl: "https://kassan.example/1", cost: { subtotalAmount: { amount: "1299.0", currencyCode: "SEK" } },
    lines: { nodes: [{ id: "rad", quantity: 1, cost: { amountPerQuantity: { amount: "1299.0", currencyCode: "SEK" } }, merchandise: { id: "variant", title: "42", availableForSale: true, image: null, selectedOptions: [{ name: "Storlek", value: "42" }], product: { handle: "sko", title: "Sko", productType: "", vendor: "", options: [], metafield: null, exempel: exempel === null ? null : { value: exempel } } } }] },
  }) as Parameters<typeof tillKorg>[0];

  it("behåller märkningen, så att de aldrig ser ut som riktiga skor", () => {
    const ra = somButiken(tillProdukt(provskor[0]!));
    expect(tillSko(ra, "sv")!.exempel).toBe(true);
    expect(tillSko({ ...ra, metafields: ra.metafields.filter((m) => m?.key !== "exempel") }, "sv")!.exempel).toBe(false);
  });
  it("går inte att betala", () => expect(tillKorg(korg("true"))).toMatchObject({ kassa: null, exempel: true }));
  it("går att betala först när provköp är påslaget", () => expect(tillKorg(korg("true"), true)).toMatchObject({ kassa: "https://kassan.example/1", exempel: true }));
  it("stör inte riktiga skor", () => {
    expect(tillKorg(korg(null))).toMatchObject({ kassa: "https://kassan.example/1", exempel: false });
    expect(tillKorg(korg("false"))).toMatchObject({ kassa: "https://kassan.example/1", exempel: false });
  });
  it("hämtas med bildernas adresser", async () => {
    let fragan = "";
    const svar = async (_: unknown, init?: RequestInit) => { fragan = String(init?.body); return Response.json({ data: { products: { nodes: [somButiken(tillProdukt(provskor[0]!))], pageInfo: { hasNextPage: false, endCursor: null } } } }); };
    const skor = await hamtaSkor({ doman: "prov.myshopify.com", nyckel: "prov", fetch: svar as typeof fetch });
    expect(skor[0]).toMatchObject({ handle: "exempel-omvag", exempel: true });
    expect(fragan).toContain("reference");
  });
});
