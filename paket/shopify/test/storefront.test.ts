import { describe, expect, it } from "vitest";
import { exempelskor } from "../src/exempel";
import { sok, tolkaFraga } from "../src/sok";
import { tillSko } from "../src/storefront";

type Ra = Parameters<typeof tillSko>[0];
const ra = (falt: Record<string, string>): Ra => ({
  id: "gid://shopify/Product/1", handle: "prov", title: "Prov", description: "", productType: "", vendor: "Leverantören",
  featuredImage: null, images: { nodes: [] }, options: [],
  priceRange: { minVariantPrice: { amount: "999.0", currencyCode: "SEK" } }, compareAtPriceRange: { minVariantPrice: { amount: "0.0", currencyCode: "SEK" } },
  variants: { nodes: [{ id: "gid://shopify/ProductVariant/1", availableForSale: true, selectedOptions: [{ name: "Storlek", value: "42" }] }] },
  metafields: Object.entries(falt).map(([key, value]) => ({ key, value })),
}) as unknown as Ra;

describe("skor från Shopify", () => {
  it("hittar aldrig på en uppgift som leverantören inte har lämnat", () => {
    const sko = tillSko(ra({ skotyp: "sneaker" }), "sv")!;
    expect(sko).toMatchObject({ last: null, farg: null, klackMm: null, leveransdagar: null, tillverkare: null, omdomen: null, granser: null, modell: null });
    expect(sko.material).toEqual({ ovandel: null, foder: null, yttersula: null, snoren: null });
    expect(sko.storlekar[0]!.matt).toBeNull();
  });
  it("läser det som finns", () => {
    const sko = tillSko(ra({ skotyp: "kanga", last: "bred", klackhojd: "0", leveransdagar: "[4,8]", innermatt: '{"42":{"langd":281,"bredd":102}}', material_ovandel: "lader" }), "sv")!;
    expect(sko).toMatchObject({ kategori: "kangor", last: "bred", klackMm: 0, leveransdagar: [4, 8] });
    expect(sko.storlekar[0]!.matt).toEqual({ eu: 42, inreLangd: 281, inreBredd: 102, kalla: "leverantor" });
    expect(sko.material.ovandel).toBe("lader");
  });
  it.each(["[0,0]", "[8]", "snart", '["4","8"]', "null"])("litar inte på leveranstiden %s", (v) => {
    expect(tillSko(ra({ skotyp: "sneaker", leveransdagar: v }), "sv")!.leveransdagar).toBeNull();
  });
  it("visar inte produkter som inte är skor", () => expect(tillSko(ra({}), "sv")).toBeNull());
  it("visar inte en sko utan storlekar", () => {
    const utan = { ...ra({ skotyp: "sneaker" }), variants: { nodes: [] } } as unknown as Ra;
    expect(tillSko(utan, "sv")).toBeNull();
  });
  it("utger sig inte för att klara ett krav när uppgiften saknas", () => {
    const okand = tillSko(ra({ skotyp: "sneaker" }), "sv")!;
    for (const q of ["svarta skor", "högst 20 mm klack", "bred läst"]) expect(sok([okand, ...exempelskor], tolkaFraga(q)).map((t) => t.sko.handle)).not.toContain("prov");
  });
});
