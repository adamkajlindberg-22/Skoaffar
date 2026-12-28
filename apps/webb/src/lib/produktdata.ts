import type { Helsko, Sprak } from "@kardua/shopify";

/** Uppgifter om skon för sökmotorer. Bara riktiga skor, och bara sådant leverantören eller vi själva vet. */
export function produktdata(sko: Helsko, sprak: Sprak, adress: string, stig: { namn: string; adress: string }[]) {
  const hel = (b: string) => (b.startsWith("/") ? new URL(b, adress).href : b);
  const bilder = [...new Set([sko.bilder.kort, sko.bilder.dag, sko.bilder.par, ...sko.bilder.nara.map((n) => n.src)])].slice(0, 8).map(hel);
  const market = sko.leverantor ? { brand: { "@type": "Brand", name: sko.leverantor } } : {};
  const retur = { "@type": "MerchantReturnPolicy", applicableCountry: "SE", returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow", merchantReturnDays: 30, returnMethod: "https://schema.org/ReturnByMail" };
  return [
    {
      "@context": "https://schema.org", "@type": "ProductGroup", name: sko.namn, description: sko.beskrivning[sprak], url: adress, image: bilder, productGroupID: sko.handle, variesBy: ["https://schema.org/size"], ...market,
      ...(sko.omdomen ? { aggregateRating: { "@type": "AggregateRating", ratingValue: sko.omdomen.snitt, reviewCount: sko.omdomen.antal, bestRating: 5 } } : {}),
      hasVariant: sko.storlekar.map((s) => ({
        "@type": "Product", name: `${sko.namn}, EU ${s.eu}`, sku: s.variantId.split("/").at(-1), size: { "@type": "SizeSpecification", name: String(s.eu), sizeSystem: "https://schema.org/WearableSizeSystemEU" }, image: bilder[0], ...market,
        ...(s.ean ? { gtin: s.ean } : {}),
        ...(s.matt && s.matt.kalla !== "raknad" ? { additionalProperty: [{ "@type": "PropertyValue", name: sprak === "sv" ? "Innermått, längd" : "Inner length", value: s.matt.inreLangd, unitCode: "MMT" }] } : {}),
        offers: { "@type": "Offer", price: (s.pris ?? sko.pris).belopp, priceCurrency: sko.pris.valuta, itemCondition: "https://schema.org/NewCondition", availability: `https://schema.org/${s.iLager ? "InStock" : "OutOfStock"}`, url: `${adress}?storlek=${s.eu}`, hasMerchantReturnPolicy: retur },
      })),
    },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [...stig, { namn: sko.namn, adress }].map((s, i) => ({ "@type": "ListItem", position: i + 1, name: s.namn, item: s.adress })) },
  ];
}
