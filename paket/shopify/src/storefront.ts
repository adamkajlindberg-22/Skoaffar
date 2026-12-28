import type { Granser, Kalla, Last, Skotyp } from "@kardua/passform";
import type { Fargnyckel, Flertext, Kategori, Korg, Korgrad, Materialnyckel, Pris, Sko, Sprak, Storlek, Tillverkare, Underlag, Vader, Vardvara } from "./typer";

/** Shopifys Storefront API. Körs bara på servern, så nyckeln aldrig når webbläsaren. */
export const APIVERSION = "2026-10";

export interface Butik {
  doman: string;
  nyckel: string;
  land?: string;
  sprak?: Sprak;
  /** Kundens IP-adress, så att Shopify kan skilja kunder från robotar. */
  ip?: string;
  /** Släpper fram exempelskor till kassan. Bara när Shopifys betalningar står i testläge. */
  provkop?: boolean;
  fetch?: typeof fetch;
}

export class Shopifyfel extends Error {
  constructor(message: string, readonly detaljer?: unknown) {
    super(message);
    this.name = "Shopifyfel";
  }
}

/** Fälten i namnrymden kardua. upplagg.ts beskriver vad varje fält får innehålla. */
export const METAFALT = [
  "innermatt", "material_ovandel", "material_foder", "material_yttersula", "material_snoren", "last", "skotyp", "underlag", "vader",
  "klackhojd", "farg", "tillverkare", "ansvarig_eu", "skovard", "modell_dag", "modell_rontgen", "leveransdagar", "lagsta_pris_30", "granser", "exempel",
] as const;

const SKOFALT = /* GraphQL */ `
  id handle title description productType vendor
  featuredImage { url altText }
  images(first: 6) { nodes { url altText } }
  priceRange { minVariantPrice { amount currencyCode } }
  compareAtPriceRange { minVariantPrice { amount currencyCode } }
  options { name optionValues { name } }
  variants(first: 60) { nodes { id availableForSale selectedOptions { name value } } }
  metafields(identifiers: [${METAFALT.map((key) => `{ namespace: "kardua", key: "${key}" }`).join(", ")}]) { key value reference { ... on MediaImage { image { url } } } }
`;

const KORGFALT = /* GraphQL */ `
  id checkoutUrl
  cost { subtotalAmount { amount currencyCode } }
  lines(first: 60) { nodes {
    id quantity
    cost { amountPerQuantity { amount currencyCode } }
    merchandise { ... on ProductVariant {
      id title image { url } selectedOptions { name value }
      product { handle title productType vendor metafield(namespace: "kardua", key: "leveransdagar") { value } exempel: metafield(namespace: "kardua", key: "exempel") { value } }
    } }
  } }
`;

const KONTEXT = "@inContext(country: $land, language: $sprak)";

export async function fraga<T>(butik: Butik, query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const svar = await (butik.fetch ?? fetch)(`https://${butik.doman}/api/${APIVERSION}/graphql.json`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Shopify-Storefront-Private-Token": butik.nyckel,
      ...(butik.ip ? { "Shopify-Storefront-Buyer-IP": butik.ip } : {}),
    },
    body: JSON.stringify({ query, variables: { land: butik.land ?? "SE", sprak: (butik.sprak ?? "sv").toUpperCase(), ...variables } }),
    signal: AbortSignal.timeout(8000),
  });
  if (!svar.ok) throw new Shopifyfel(`Shopify svarade ${svar.status}`);
  const { data, errors } = (await svar.json()) as { data?: T; errors?: unknown };
  if (errors || !data) throw new Shopifyfel("Shopify kunde inte svara på frågan", errors);
  return data;
}

interface RaPris { amount: string; currencyCode: string }
interface RaSko {
  id: string; handle: string; title: string; description: string; productType: string; vendor: string;
  featuredImage: { url: string; altText: string | null } | null;
  images: { nodes: { url: string; altText: string | null }[] };
  priceRange: { minVariantPrice: RaPris };
  compareAtPriceRange: { minVariantPrice: RaPris };
  options: { name: string; optionValues: { name: string }[] }[];
  variants: { nodes: { id: string; availableForSale: boolean; selectedOptions: { name: string; value: string }[] }[] };
  metafields: ({ key: string; value: string; reference?: { image?: { url: string } | null } | null } | null)[];
}

const pris = (p: RaPris): Pris => ({ belopp: Number(p.amount), valuta: p.currencyCode });
const lasJson = <T>(text: string | undefined): T | null => {
  if (!text) return null;
  try { return JSON.parse(text) as T; } catch { return null; }
};
const lasDagar = (text: string | undefined): [number, number] | null => {
  const d = lasJson<unknown>(text);
  return Array.isArray(d) && d.length === 2 && d.every((x) => Number.isInteger(x) && x > 0) ? [d[0], d[1]] : null;
};
const arStorlek = (namn: string) => /storlek|size/i.test(namn);
export const kategoriAv: Record<Skotyp, Kategori> = { sneaker: "sneakers", kanga: "kangor", ballerina: "ballerinor", loafer: "loafers", pump: "pumps", lopsko: "lopskor", stovel: "stovlar", finsko: "finskor", sandal: "sandaler", toffla: "tofflor" };
const skotyper = Object.keys(kategoriAv) as Skotyp[];

/**
 * Gör om en Shopify-produkt till Karduas sko. Saknas en uppgift blir den null, aldrig en gissning.
 * innermatt är JSON: { "42": { "langd": 280, "bredd": 101, "kalla": "leverantor" } }
 */
export function tillSko(ra: RaSko, sprak: Sprak): Sko | null {
  const m = Object.fromEntries(ra.metafields.filter((f) => f !== null).map((f) => [f.key, f.value]));
  const fil = (key: string) => ra.metafields.find((f) => f?.key === key)?.reference?.image?.url ?? "";
  const typ = m.skotyp as Skotyp | undefined;
  if (!typ || !skotyper.includes(typ)) return null;
  const matt = lasJson<Record<string, { langd: number; bredd?: number; kalla?: Kalla }>>(m.innermatt) ?? {};
  const text = (t: string): Flertext => ({ sv: t, en: t });

  const storlekar: Storlek[] = ra.variants.nodes.flatMap((v) => {
    const eu = Number(v.selectedOptions.find((o) => arStorlek(o.name))?.value.replace(",", "."));
    if (!Number.isFinite(eu)) return [];
    const r = matt[String(eu)];
    return [{ eu, variantId: v.id, iLager: v.availableForSale, matt: r ? { eu, inreLangd: r.langd, inreBredd: r.bredd, kalla: r.kalla ?? "leverantor" } : null }];
  }).sort((a, b) => a.eu - b.eu);
  if (!storlekar.length) return null;

  const nu = pris(ra.priceRange.minVariantPrice);
  const fore = pris(ra.compareAtPriceRange.minVariantPrice);
  const nedsatt = fore.belopp > nu.belopp;
  const lagsta = Number(m.lagsta_pris_30);
    const bild = ra.featuredImage?.url ?? ra.images.nodes[0]?.url ?? "";

  return {
    id: ra.id, handle: ra.handle, namn: ra.title, kategori: kategoriAv[typ], typ, last: (m.last as Last | undefined) ?? null,
    farg: (m.farg as Fargnyckel | undefined) ?? null, rubrik: text(ra.productType || ra.title), alt: text(ra.featuredImage?.altText ?? ra.title), beskrivning: text(ra.description),
    pris: nu, forePris: nedsatt ? fore : null, lagstaPris30: nedsatt && Number.isFinite(lagsta) && lagsta > 0 ? { belopp: lagsta, valuta: nu.valuta } : null,
    storlekar,
    material: {
      ovandel: (m.material_ovandel as Materialnyckel | undefined) ?? null, foder: (m.material_foder as Materialnyckel | undefined) ?? null,
      yttersula: (m.material_yttersula as Materialnyckel | undefined) ?? null, snoren: (m.material_snoren as Materialnyckel | undefined) ?? null,
    },
    underlag: lasJson<Underlag[]>(m.underlag) ?? [], vader: lasJson<Vader[]>(m.vader) ?? [], klackMm: m.klackhojd && Number.isFinite(Number(m.klackhojd)) ? Number(m.klackhojd) : null,
    leveransdagar: lasDagar(m.leveransdagar), leverantor: ra.vendor,
    tillverkare: lasJson<Tillverkare>(m.tillverkare), ansvarigEu: lasJson<Tillverkare>(m.ansvarig_eu),
    skovard: lasJson<string[]>(m.skovard) ?? [], syskon: [],
    bilder: { kort: bild, dag: fil("modell_dag") || bild, rontgen: fil("modell_rontgen"), par: ra.images.nodes[1]?.url ?? bild, fri: null, form: null, nara: ra.images.nodes.slice(2, 5).map((b) => ({ src: b.url, text: text(b.altText ?? "") })) },
    modell: null, granser: lasJson<Granser>(m.granser), omdomen: null, exempel: m.exempel === "true",
  } satisfies Sko;
}

export async function hamtaSkor(butik: Butik): Promise<Sko[]> {
  const skor: Sko[] = [];
  let efter: string | null = null;
  do {
    const data: { products: { nodes: RaSko[]; pageInfo: { hasNextPage: boolean; endCursor: string | null } } } = await fraga(
      butik,
      `query Skor($efter: String, $land: CountryCode, $sprak: LanguageCode) ${KONTEXT} { products(first: 50, after: $efter, query: "available_for_sale:true") { nodes { ${SKOFALT} } pageInfo { hasNextPage endCursor } } }`,
      { efter },
    );
    skor.push(...data.products.nodes.map((p) => tillSko(p, butik.sprak ?? "sv")).filter((s) => s !== null));
    efter = data.products.pageInfo.hasNextPage ? data.products.pageInfo.endCursor : null;
  } while (efter);
  return skor;
}

export async function hamtaSko(butik: Butik, handle: string): Promise<Sko | null> {
  const data = await fraga<{ product: RaSko | null }>(
    butik,
    `query Sko($handle: String!, $land: CountryCode, $sprak: LanguageCode) ${KONTEXT} { product(handle: $handle) { ${SKOFALT} } }`,
    { handle },
  );
  return data.product ? tillSko(data.product, butik.sprak ?? "sv") : null;
}

/** Skovården ligger i en samling som heter "skovard" i Shopify. */
export async function hamtaVard(butik: Butik): Promise<Vardvara[]> {
  type Ra = Pick<RaSko, "id" | "handle" | "title" | "description" | "priceRange" | "variants"> & { metafield: { value: string } | null };
  const data = await fraga<{ collection: { products: { nodes: Ra[] } } | null }>(
    butik,
    `query Vard($land: CountryCode, $sprak: LanguageCode) ${KONTEXT} { collection(handle: "skovard") { products(first: 40) { nodes {
      id handle title description priceRange { minVariantPrice { amount currencyCode } }
      variants(first: 1) { nodes { id availableForSale selectedOptions { name value } } }
      metafield(namespace: "kardua", key: "for_material") { value }
    } } } }`,
  );
  return (data.collection?.products.nodes ?? []).flatMap((p) => {
    const variant = p.variants.nodes[0];
    if (!variant?.availableForSale) return [];
    return [{
      id: p.id, handle: p.handle, namn: { sv: p.title, en: p.title }, varfor: { sv: p.description, en: p.description },
      pris: pris(p.priceRange.minVariantPrice), variantId: variant.id, material: lasJson<Materialnyckel[]>(p.metafield?.value) ?? [], exempel: false,
    }];
  });
}

interface RaKorg {
  id: string; checkoutUrl: string; cost: { subtotalAmount: RaPris };
  lines: { nodes: { id: string; quantity: number; cost: { amountPerQuantity: RaPris }; merchandise: {
    id: string; title: string; image: { url: string } | null; selectedOptions: { name: string; value: string }[];
    product: { handle: string; title: string; productType: string; vendor: string; metafield: { value: string } | null; exempel?: { value: string } | null };
  } }[] };
}

/** Ligger en exempelsko i korgen finns ingen kassa, om inte provköp är påslaget. */
export function tillKorg(ra: RaKorg, provkop = false): Korg {
  const rader: Korgrad[] = ra.lines.nodes.map((l) => {
    const eu = Number(l.merchandise.selectedOptions.find((o) => arStorlek(o.name))?.value.replace(",", "."));
    return {
      id: l.id, variantId: l.merchandise.id, handle: l.merchandise.product.handle, namn: l.merchandise.product.title,
      detalj: { sv: l.merchandise.product.productType, en: l.merchandise.product.productType }, eu: Number.isFinite(eu) ? eu : null, antal: l.quantity,
      pris: pris(l.cost.amountPerQuantity), bild: l.merchandise.image?.url ?? null,
      leveransdagar: lasDagar(l.merchandise.product.metafield?.value), leverantor: l.merchandise.product.vendor,
    };
  });
  const exempel = ra.lines.nodes.some((l) => l.merchandise.product.exempel?.value === "true");
  return { id: ra.id, rader, summa: pris(ra.cost.subtotalAmount), kassa: exempel && !provkop ? null : ra.checkoutUrl, exempel };
}

type Korgsvar = Record<string, { cart: RaKorg | null; userErrors: { message: string }[] }>;

async function andraKorg(butik: Butik, namn: string, args: string, anrop: string, variables: Record<string, unknown>): Promise<Korg> {
  const data = await fraga<Korgsvar>(
    butik,
    `mutation Korg(${args}, $land: CountryCode, $sprak: LanguageCode) ${KONTEXT} { ${namn}(${anrop}) { cart { ${KORGFALT} } userErrors { message } } }`,
    variables,
  );
  const svar = data[namn];
  if (!svar?.cart || svar.userErrors.length) throw new Shopifyfel(svar?.userErrors[0]?.message ?? "Varukorgen kunde inte ändras", svar?.userErrors);
  return tillKorg(svar.cart, butik.provkop);
}

export async function hamtaKorg(butik: Butik, id: string): Promise<Korg | null> {
  const data = await fraga<{ cart: RaKorg | null }>(butik, `query Korg($id: ID!, $land: CountryCode, $sprak: LanguageCode) ${KONTEXT} { cart(id: $id) { ${KORGFALT} } }`, { id });
  return data.cart ? tillKorg(data.cart, butik.provkop) : null;
}

export const skapaKorg = (butik: Butik, variantId: string, antal = 1, kundtoken?: string) =>
  andraKorg(butik, "cartCreate", "$input: CartInput!", "input: $input", {
    input: { lines: [{ merchandiseId: variantId, quantity: antal }], buyerIdentity: { countryCode: butik.land ?? "SE", ...(kundtoken ? { customerAccessToken: kundtoken } : {}) } },
  });

export const laggTill = (butik: Butik, id: string, variantId: string, antal = 1) =>
  andraKorg(butik, "cartLinesAdd", "$id: ID!, $lines: [CartLineInput!]!", "cartId: $id, lines: $lines", { id, lines: [{ merchandiseId: variantId, quantity: antal }] });

export const andraRad = (butik: Butik, id: string, radId: string, antal: number, variantId?: string) =>
  antal > 0
    ? andraKorg(butik, "cartLinesUpdate", "$id: ID!, $lines: [CartLineUpdateInput!]!", "cartId: $id, lines: $lines", { id, lines: [{ id: radId, quantity: antal, ...(variantId ? { merchandiseId: variantId } : {}) }] })
    : andraKorg(butik, "cartLinesRemove", "$id: ID!, $radIds: [ID!]!", "cartId: $id, lineIds: $radIds", { id, radIds: [radId] });
