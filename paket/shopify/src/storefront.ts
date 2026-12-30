import type { Granser, Skostorlek } from "@kardua/passform";
import type { Flertext, Helsko, Korg, Korgrad, Pris, Sko, Sprak, Storlek, Tillverkare, Vardvara } from "./typer";
import { sortnamn, friformAv, kategoriAv, lasBeskrivning, lasFarg, lasKalla, lasLast, lasMaterial, lasStorlek, lasTyp, lasUnderlag, lasVader } from "./varden";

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
  "klackhojd", "farg", "farggrupp", "tillverkare", "ansvarig_eu", "skovard", "modell_dag", "modell_rontgen", "fri_bild", "leveransdagar", "lagsta_pris_30", "granser", "exempel",
] as const;

const SKOFALT = /* GraphQL */ `
  id handle title descriptionHtml productType vendor
  featuredImage { url altText width height }
  images(first: 12) { nodes { url altText width height } }
  options { name optionValues { name } }
  variants(first: 250) { nodes { id availableForSale barcode price { amount currencyCode } compareAtPrice { amount currencyCode } image { url altText width height } selectedOptions { name value } } }
  metafields(identifiers: [${METAFALT.map((key) => `{ namespace: "kardua", key: "${key}" }`).join(", ")}]) { key value reference { ... on MediaImage { image { url altText width height } } } }
  betyg: metafield(namespace: "reviews", key: "rating") { value }
  betygsantal: metafield(namespace: "reviews", key: "rating_count") { value }
`;

const KORGFALT = /* GraphQL */ `
  id checkoutUrl
  cost { subtotalAmount { amount currencyCode } }
  lines(first: 60) { nodes {
    id quantity
    cost { amountPerQuantity { amount currencyCode } totalAmount { amount currencyCode } }
    merchandise { ... on ProductVariant {
      id title image { url } selectedOptions { name value }
      availableForSale
      product { handle title productType vendor options { name optionValues { name } } metafield(namespace: "kardua", key: "leveransdagar") { value } exempel: metafield(namespace: "kardua", key: "exempel") { value } }
    } }
  } }
`;

const KONTEXT = "@inContext(country: $land, language: $sprak)";

const vanta = (ms: number) => new Promise((klar) => setTimeout(klar, ms));
/* Sådant som går över av sig självt: nätet, en överbelastad server eller för många frågor på en gång. */
const gerOver = (status: number) => status === 429 || status >= 500;

/** Ställer en fråga till Shopify. forsok: hur många gånger den får ställas. Bara läsningar får ställas om, annars kan en vara läggas i korgen två gånger. */
export async function fraga<T>(butik: Butik, query: string, variables: Record<string, unknown> = {}, forsok = /^\s*mutation/.test(query) ? 1 : 3): Promise<T> {
  for (let nr = 1; ; nr++) {
    try {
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
      if (!svar.ok) throw new Shopifyfel(`Shopify svarade ${svar.status}`, { status: svar.status });
      const { data, errors } = (await svar.json()) as { data?: T; errors?: { extensions?: { code?: string } }[] };
      const strypt = Array.isArray(errors) && errors.some((e) => e.extensions?.code === "THROTTLED");
      if (errors || !data) throw new Shopifyfel("Shopify kunde inte svara på frågan", strypt ? { status: 429 } : errors);
      return data;
    } catch (e) {
      const status = e instanceof Shopifyfel ? (e.detaljer as { status?: number } | undefined)?.status : 503;
      if (nr >= forsok || !status || !gerOver(status)) throw e;
      await vanta(300 * nr ** 2);
    }
  }
}

interface RaPris { amount: string; currencyCode: string }
interface RaBild { url: string; altText: string | null; width?: number | null; height?: number | null }
interface RaVariant { id: string; availableForSale: boolean; barcode?: string | null; price: RaPris; compareAtPrice: RaPris | null; image?: RaBild | null; selectedOptions: { name: string; value: string }[] }
export interface RaSko {
  id: string; handle: string; title: string; descriptionHtml: string; productType: string; vendor: string;
  featuredImage: RaBild | null;
  images: { nodes: RaBild[] };
  options: { name: string; optionValues: { name: string }[] }[];
  variants: { nodes: RaVariant[] };
  metafields: ({ key: string; value: string; reference?: { image?: RaBild | null } | null } | null)[];
  betyg?: { value: string } | null;
  betygsantal?: { value: string } | null;
}

const pris = (p: RaPris): Pris => ({ belopp: Number(p.amount), valuta: p.currencyCode });
const lasJson = (text: string | undefined): unknown => {
  if (!text) return null;
  try { return JSON.parse(text) as unknown; } catch { return null; }
};
const objekt = (v: unknown): Record<string, unknown> | null => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null);
const tal = (v: unknown, min: number, max: number): number | null => { const n = typeof v === "string" && v.trim() ? Number(v.replace(",", ".")) : v; return typeof n === "number" && Number.isFinite(n) && n >= min && n <= max ? n : null; };
const lasDagar = (text: string | undefined): [number, number] | null => {
  const d = lasJson(text);
  return Array.isArray(d) && d.length === 2 && d.every((x) => Number.isInteger(x) && x > 0 && x <= 90) && d[0] <= d[1] ? [d[0], d[1]] : null;
};
const lasKontakt = (v: unknown): Tillverkare | null => {
  const o = objekt(v);
  const del = (k: string) => (typeof o?.[k] === "string" ? (o[k] as string).trim().slice(0, 200) : "");
  return del("namn") && del("adress") && del("epost") ? { namn: del("namn"), adress: del("adress"), epost: del("epost") } : null;
};
const arStorlek = (namn: string) => /storlek|size|\bstr\b/i.test(namn);
const arFarg = (namn: string) => /f[äa]rg|colou?r/i.test(namn);
const slugg = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Vad som saknas eller är fel i en produkt. stopp: skon visas inte, eller får inte säljas så. fel: uppgiften går inte att läsa. saknas: sidan säger att den saknas. */
export interface Faltbrist { handle: string; namn: string; falt: (typeof METAFALT)[number] | "storlek" | "pris" | "bild" | "beskrivning" | "namn" | "ean" | "engelska"; slag: "stopp" | "fel" | "saknas"; varde?: string }

/* Alternativet som är storleken. Heter det något annat duger det om alla värden går att läsa som storlekar. */
const storleksnamn = (ra: Pick<RaSko, "options" | "variants">): string | null => {
  const namn = ra.options.length ? ra.options.map((o) => o.name) : [...new Set(ra.variants.nodes.flatMap((v) => v.selectedOptions.map((o) => o.name)))];
  return namn.find(arStorlek) ?? namn.find((n) => ra.options.find((o) => o.name === n)?.optionValues.every((v) => lasStorlek(v.name) !== null)) ?? null;
};
const valet = (v: { selectedOptions: { name: string; value: string }[] }, namn: string | null) => v.selectedOptions.find((o) => o.name === namn)?.value ?? null;
/* Ligger flera färger i samma produkt blir varje färg en egen sko. Två streck i rad finns aldrig i Shopifys egna adresser. */
const fargadress = (handle: string, farg: string) => `${handle}--${slugg(farg)}`;
const fargval = (options: RaSko["options"]) => { const o = options.find((x) => arFarg(x.name)); return o && o.optionValues.length > 1 ? o.name : null; };

/**
 * Gör om en Shopify-produkt till Karduas skor, en per färg. Saknas en uppgift, eller går den inte att läsa, blir den null. Aldrig en gissning, och aldrig ett värde sidan inte känner till.
 * innermatt är JSON: { "42": { "langd": 280, "bredd": 101, "kalla": "leverantor" } }
 */
export function lasProdukt(ra: RaSko, sprak: Sprak): { skor: Helsko[]; brister: Faltbrist[] } {
  const brister: Faltbrist[] = [];
  const namn = ra.title.replace(/\s+/g, " ").trim().slice(0, 160) || ra.handle;
  const brist = (falt: Faltbrist["falt"], slag: Faltbrist["slag"], varde?: string) => void brister.push({ handle: ra.handle, namn, falt, slag, ...(varde ? { varde: varde.slice(0, 80) } : {}) });
  const m = Object.fromEntries(ra.metafields.filter((f) => f !== null).map((f) => [f.key, f.value])) as Partial<Record<(typeof METAFALT)[number], string>>;
  const fil = (key: (typeof METAFALT)[number]) => ra.metafields.find((f) => f?.key === key)?.reference?.image ?? null;
  const exempel = m.exempel === "true";

  /** Ett värde ur en fast lista. */
  const ett = <T>(falt: (typeof METAFALT)[number], las: (v: unknown) => T | null, kravs: boolean): T | null => {
    const v = las(m[falt]);
    if (v === null && m[falt]) brist(falt, "fel", m[falt]); else if (v === null && kravs) brist(falt, "saknas");
    return v;
  };
  const flera = <T>(falt: "underlag" | "vader", las: (v: unknown) => T | null): T[] => {
    const lista = lasJson(m[falt]);
    if (!m[falt]) { brist(falt, "saknas"); return []; }
    const ut = Array.isArray(lista) ? lista.map(las) : [null];
    if (ut.includes(null)) brist(falt, "fel", m[falt]);
    return [...new Set(ut.filter((x) => x !== null))];
  };

  const typ = lasTyp(m.skotyp);
  if (!typ) { brist("skotyp", "stopp", m.skotyp); return { skor: [], brister }; }

  const storleksval = storleksnamn(ra);
  const flerfarg = fargval(ra.options);
  const matt = lasMatt(m.innermatt);
  if (matt === null) brist("innermatt", "fel", m.innermatt);
  else if (!matt.size) brist("innermatt", "saknas");
  const klackMm = ett("klackhojd", (v) => tal(v, 0, 200), true);
  const gemensamt = {
    typ, kategori: kategoriAv[typ], last: ett("last", lasLast, true), klackMm: klackMm === null ? null : Math.round(klackMm),
    material: { ovandel: ett("material_ovandel", lasMaterial, true), foder: ett("material_foder", lasMaterial, true), yttersula: ett("material_yttersula", lasMaterial, true), snoren: ett("material_snoren", lasMaterial, false) },
    underlag: flera("underlag", lasUnderlag), vader: flera("vader", lasVader),
    leveransdagar: ett("leveransdagar", (v) => lasDagar(v as string | undefined), true), leverantor: ra.vendor.trim(),
    tillverkare: ett("tillverkare", (v) => lasKontakt(lasJson(v as string | undefined)), true), ansvarigEu: ett("ansvarig_eu", (v) => lasKontakt(lasJson(v as string | undefined)), true),
    skovard: ((l) => (Array.isArray(l) ? l.filter((x) => typeof x === "string") : []))(lasJson(m.skovard)),
    granser: ett("granser", (v) => { const g = lasJson(v as string | undefined), [min, max] = Array.isArray(g) && g.length === 2 ? g.map((x) => tal(x, 0, 40)) : []; return typeof min === "number" && typeof max === "number" && min < max ? ([min, max] as Granser) : null; }, false),
    omdomen: lasOmdomen(ra), exempel,
  };
  const beskrivning = lasBeskrivning(ra.descriptionHtml);
  if (!beskrivning) brist("beskrivning", "saknas");
  const farg = lasFarg(m.farg);
  if (!flerfarg && !farg) brist("farg", m.farg ? "fel" : "saknas", m.farg);

  const olasta = new Set<string>();
  const skor: Helsko[] = [];
  for (const val of flerfarg ? ra.options.find((o) => o.name === flerfarg)!.optionValues.map((v) => v.name) : [null]) {
    const handle = val === null ? ra.handle : fargadress(ra.handle, val);
    const varianter = ra.variants.nodes.filter((v) => val === null || valet(v, flerfarg) === val);
    const lasta = varianter.flatMap((v) => {
      const text = valet(v, storleksval);
      const eu = text === null ? null : lasStorlek(text);
      if (eu === null) { olasta.add(text ?? v.selectedOptions.map((o) => o.value).join(" / ")); return []; }
      return [{ eu, v }];
    }).filter((x, i, alla) => alla.findIndex((y) => y.eu === x.eu) === i).sort((a, b) => a.eu - b.eu);
    if (!lasta.length) { brist("storlek", "stopp", [...olasta].slice(0, 4).join(", ")); continue; }

    /* Priset som visas är det lägsta som går att köpa. Kostar en storlek något annat står det på storleken. */
    const kopbara = lasta.some((x) => x.v.availableForSale) ? lasta.filter((x) => x.v.availableForSale) : lasta;
    const billigast = kopbara.reduce((a, b) => (Number(b.v.price.amount) < Number(a.v.price.amount) ? b : a));
    const nu = pris(billigast.v.price);
    if (!(nu.belopp > 0)) { brist("pris", "stopp"); continue; }
    /* Ett sänkt pris får bara visas tillsammans med det lägsta priset de senaste 30 dagarna, och bara om det verkligen är sänkt. */
    const fore = billigast.v.compareAtPrice ? pris(billigast.v.compareAtPrice) : null;
    const lagsta = tal(m.lagsta_pris_30, 1, 1e6);
    const nedsatt = !!fore && fore.belopp > nu.belopp && lagsta !== null && lagsta > nu.belopp;
    if (fore && fore.belopp > nu.belopp && !nedsatt) brist("lagsta_pris_30", lagsta === null ? "saknas" : "fel", m.lagsta_pris_30);

    const foton = [...new Map([...(val !== null ? [billigast.v.image ?? null] : [ra.featuredImage]), ...ra.images.nodes.filter((b) => val === null || norm(b.altText).includes(norm(val)))].filter((b) => b !== null).map((b) => [b.url, b])).values()];
    if (!foton.length && val !== null && ra.featuredImage) foton.push(ra.featuredImage);
    const forst = foton[0];
    if (!forst) { brist("bild", "stopp"); continue; }
    const egenFarg = val === null ? farg : lasFarg(val);
    if (val !== null && !egenFarg) brist("farg", "fel", val);
    const text = (t: string): Flertext => ({ sv: t, en: t });
    const fri = val === null ? fil("fri_bild") : null, dag = fil("modell_dag"), rontgen = fil("modell_rontgen");
    const lampa = val === null && !!dag && !!rontgen;

    skor.push({
      ...gemensamt, id: ra.id, handle, namn, farg: egenFarg,
      rubrik: ra.productType.trim() ? text(ra.productType.trim()) : sortnamn[typ], alt: text(forst.altText?.trim() || namn), beskrivning: text(beskrivning),
      pris: nu, forePris: nedsatt ? fore : null, lagstaPris30: nedsatt ? { belopp: lagsta, valuta: nu.valuta } : null,
      storlekar: lasta.map(({ eu, v }): Storlek => ({
        eu, variantId: v.id, iLager: v.availableForSale, matt: matt?.get(eu) ?? null,
        ...(Number(v.price.amount) !== nu.belopp ? { pris: pris(v.price) } : {}), ...(v.barcode && /^\d{8,14}$/.test(v.barcode) ? { ean: v.barcode } : {}),
      })),
      syskon: [], grupp: m.farggrupp?.trim() || (val !== null ? ra.id : null),
      bilder: {
        kort: forst.url, dag: lampa ? dag.url : forst.url, rontgen: lampa ? rontgen.url : "", par: (foton.slice(1).find((b) => !b.width || !b.height || (b.width >= 1800 && b.width / b.height >= 1.25)) ?? forst).url,
        fri: fri?.url ?? null, form: fri ? friformAv[typ] : null,
        nara: foton.slice(1).map((b) => ({ src: b.url, text: text(b.altText?.trim() ?? ""), ...(b.width && b.height ? { bredd: b.width, hojd: b.height } : {}) })),
      },
      modell: null,
    } satisfies Helsko);
  }
  if (olasta.size && skor.length) brist("storlek", "fel", [...olasta].slice(0, 4).join(", "));
  if (matt?.size && skor.length) { const utan = [...new Set(skor.flatMap((s) => s.storlekar.filter((x) => !x.matt).map((x) => x.eu)))]; if (utan.length) brist("innermatt", "saknas", utan.join(", ")); }
  if (skor.length && skor.some((s) => s.storlekar.some((x) => !x.ean))) brist("ean", "saknas");
  return { skor, brister };
}
const norm = (s: string | null) => (s ?? "").toLowerCase();

/** Innermåtten per storlek. null när fältet inte går att lita på: trasigt, i centimeter eller med en större storlek som är kortare än en mindre. */
function lasMatt(text: string | undefined): Map<number, Skostorlek> | null {
  const ut = new Map<number, Skostorlek>();
  if (!text) return ut;
  const o = objekt(lasJson(text));
  if (!o) return null;
  for (const [nyckel, v] of Object.entries(o)) {
    const eu = lasStorlek(nyckel), rad = objekt(v), langd = tal(rad?.langd, 80, 420);
    if (eu === null || langd === null) return null;
    const bredd = rad?.bredd === undefined || rad.bredd === null ? undefined : tal(rad.bredd, 40, 160);
    if (bredd === null) return null;
    ut.set(eu, { eu, inreLangd: langd, ...(bredd !== undefined ? { inreBredd: bredd } : {}), kalla: lasKalla(rad?.kalla) ?? "leverantor" });
  }
  const iOrdning = [...ut.values()].sort((a, b) => a.eu - b.eu);
  return iOrdning.some((s, i) => i > 0 && s.inreLangd <= iOrdning[i - 1]!.inreLangd) ? null : ut;
}

/** Betyget ur Shopifys egna fält för omdömen, som omdömesapparna fyller i. */
function lasOmdomen(ra: Pick<RaSko, "betyg" | "betygsantal">): Helsko["omdomen"] {
  const b = objekt(lasJson(ra.betyg?.value)), antal = tal(ra.betygsantal?.value, 1, 1e7), hogst = tal(b?.scale_max, 1, 100), snitt = tal(b?.value, 0, hogst ?? 5);
  return b && antal !== null && snitt !== null ? { antal, snitt: Math.round((snitt / (hogst ?? 5)) * 50) / 10 } : null;
}

export const tillSko = (ra: RaSko, sprak: Sprak): Helsko | null => lasProdukt(ra, sprak).skor[0] ?? null;

/** Skorna i samma färggrupp hör ihop, och går att byta mellan på skons sida. */
export function kopplaFarger<S extends Sko>(skor: S[]): S[] {
  const grupper = new Map<string, string[]>();
  for (const s of skor) if (s.grupp) grupper.set(s.grupp, [...(grupper.get(s.grupp) ?? []), s.handle]);
  return skor.map((s) => ({ ...s, syskon: s.grupp ? grupper.get(s.grupp)!.filter((h) => h !== s.handle) : [] }));
}

/** Alla publicerade produkter så som Shopify lämnar dem, även de som är slut. */
export async function hamtaRaa(butik: Butik): Promise<RaSko[]> {
  const alla: RaSko[] = [];
  let efter: string | null = null;
  do {
    const data: { products: { nodes: RaSko[]; pageInfo: { hasNextPage: boolean; endCursor: string | null } } } = await fraga(
      butik,
      `query Skor($efter: String, $land: CountryCode, $sprak: LanguageCode) ${KONTEXT} { products(first: 50, after: $efter, sortKey: CREATED_AT, reverse: true) { nodes { ${SKOFALT} } pageInfo { hasNextPage endCursor } } }`,
      { efter },
    );
    alla.push(...data.products.nodes);
    efter = data.products.pageInfo.hasNextPage ? data.products.pageInfo.endCursor : null;
  } while (efter);
  return alla;
}

/** Skorna i butiken, de nyaste först. En slutsåld sko är med, så att dess sida finns kvar. */
export const hamtaSkor = async (butik: Butik): Promise<Helsko[]> => kopplaFarger((await hamtaRaa(butik)).flatMap((p) => lasProdukt(p, butik.sprak ?? "sv").skor));

/** En enda produkt, direkt från Shopify. En sko per färg, precis som i butiken. Tom om den inte finns. */
export async function hamtaProdukt(butik: Butik, vad: { handle: string } | { id: string }): Promise<Helsko[]> {
  const { product } = await fraga<{ product: RaSko | null }>(
    butik,
    `query Produkt($handle: String, $id: ID, $land: CountryCode, $sprak: LanguageCode) ${KONTEXT} { product(handle: $handle, id: $id) { ${SKOFALT} } }`,
    vad,
  );
  return product ? lasProdukt(product, butik.sprak ?? "sv").skor : [];
}

/** Skovården ligger i en samling som heter "skovard" i Shopify. */
export async function hamtaVard(butik: Butik): Promise<Vardvara[]> {
  interface Ra { id: string; handle: string; title: string; descriptionHtml: string; variants: { nodes: { id: string; availableForSale: boolean; price: RaPris }[] }; metafield: { value: string } | null }
  const data = await fraga<{ collection: { products: { nodes: Ra[] } } | null }>(
    butik,
    `query Vard($land: CountryCode, $sprak: LanguageCode) ${KONTEXT} { collection(handle: "skovard") { products(first: 40) { nodes {
      id handle title descriptionHtml
      variants(first: 1) { nodes { id availableForSale price { amount currencyCode } } }
      metafield(namespace: "kardua", key: "for_material") { value }
    } } } }`,
  );
  return (data.collection?.products.nodes ?? []).flatMap((p) => {
    const variant = p.variants.nodes[0], text = lasBeskrivning(p.descriptionHtml).split("\n")[0] ?? "", lista = lasJson(p.metafield?.value);
    if (!variant?.availableForSale || !(Number(variant.price.amount) > 0)) return [];
    return [{
      id: p.id, handle: p.handle, namn: { sv: p.title, en: p.title }, varfor: { sv: text, en: text },
      pris: pris(variant.price), variantId: variant.id, material: Array.isArray(lista) ? lista.map(lasMaterial).filter((x) => x !== null) : [], exempel: false,
    }];
  });
}

interface RaKorg {
  id: string; checkoutUrl: string; cost: { subtotalAmount: RaPris };
  lines: { nodes: { id: string; quantity: number; cost: { amountPerQuantity: RaPris; totalAmount?: RaPris }; merchandise: {
    id: string; title: string; availableForSale: boolean; image: { url: string } | null; selectedOptions: { name: string; value: string }[];
    product: { handle: string; title: string; productType: string; vendor: string; options: RaSko["options"]; metafield: { value: string } | null; exempel?: { value: string } | null };
  } }[] };
}

/** Ligger en exempelsko i korgen finns ingen kassa, om inte provköp är påslaget. */
export function tillKorg(ra: RaKorg, provkop = false): Korg {
  const rader: Korgrad[] = ra.lines.nodes.map((l) => {
    const { product, selectedOptions } = l.merchandise;
    const storlek = valet(l.merchandise, selectedOptions.find((o) => arStorlek(o.name))?.name ?? selectedOptions.find((o) => lasStorlek(o.value) !== null)?.name ?? null);
    const farg = valet(l.merchandise, fargval(product.options));
    return {
      id: l.id, variantId: l.merchandise.id, handle: farg ? fargadress(product.handle, farg) : product.handle, namn: product.title,
      detalj: { sv: [product.productType, farg].filter(Boolean).join(", "), en: [product.productType, farg].filter(Boolean).join(", ") }, eu: storlek ? lasStorlek(storlek) : null, antal: l.quantity, slut: !l.merchandise.availableForSale,
      pris: pris(l.cost.amountPerQuantity), ...(l.cost.totalAmount && { summa: pris(l.cost.totalAmount) }), bild: l.merchandise.image?.url ?? null,
      leveransdagar: lasDagar(product.metafield?.value), leverantor: product.vendor,
    };
  });
  const exempel = ra.lines.nodes.some((l) => l.merchandise.product.exempel?.value === "true");
  return { id: ra.id, rader, summa: pris(ra.cost.subtotalAmount), kassa: exempel && !provkop ? null : ra.checkoutUrl, exempel };
}

interface Korgfel { code?: string | null; message: string }
type Korgsvar = Record<string, { cart: RaKorg | null; userErrors: Korgfel[]; warnings?: Korgfel[] }>;

/** Storleken tog slut, eller så finns det färre par än kunden vill ha. Shopify säger det ibland som ett fel och ibland som en varning. */
const lagerkod = (fel: readonly Korgfel[] = []): Korg["varning"] =>
  fel.some((f) => f.code === "MERCHANDISE_OUT_OF_STOCK" || /sold out/i.test(f.message)) ? "slut" : fel.some((f) => f.code === "MERCHANDISE_NOT_ENOUGH_STOCK" || f.code === "MAXIMUM_EXCEEDED") ? "farre" : undefined;

async function andraKorg(butik: Butik, namn: string, args: string, anrop: string, variables: Record<string, unknown>): Promise<Korg> {
  const data = await fraga<Korgsvar>(
    butik,
    `mutation Korg(${args}, $land: CountryCode, $sprak: LanguageCode) ${KONTEXT} { ${namn}(${anrop}) { cart { ${KORGFALT} } userErrors { code message } warnings { code message } } }`,
    variables,
  );
  const svar = data[namn];
  const varning = lagerkod([...(svar?.userErrors ?? []), ...(svar?.warnings ?? [])]);
  if (!svar?.cart || (svar.userErrors.length && !varning)) throw new Shopifyfel(svar?.userErrors[0]?.message ?? "Varukorgen kunde inte ändras", varning ? { varning } : svar?.userErrors);
  return { ...tillKorg(svar.cart, butik.provkop), ...(varning && { varning }) };
}

export async function hamtaKorg(butik: Butik, id: string): Promise<Korg | null> {
  const data = await fraga<{ cart: RaKorg | null }>(butik, `query Korg($id: ID!, $land: CountryCode, $sprak: LanguageCode) ${KONTEXT} { cart(id: $id) { ${KORGFALT} } }`, { id });
  return data.cart ? tillKorg(data.cart, butik.provkop) : null;
}

export type Korgvara = Pick<Korgrad, "variantId" | "antal">;
const linjer = (varor: readonly Korgvara[]) => varor.map((v) => ({ merchandiseId: v.variantId, quantity: v.antal }));

export const skapaKorg = (butik: Butik, varor: readonly Korgvara[]) =>
  andraKorg(butik, "cartCreate", "$input: CartInput!", "input: $input", { input: { lines: linjer(varor), buyerIdentity: { countryCode: butik.land ?? "SE" } } });

export const laggTill = (butik: Butik, id: string, varor: readonly Korgvara[]) =>
  andraKorg(butik, "cartLinesAdd", "$id: ID!, $lines: [CartLineInput!]!", "cartId: $id, lines: $lines", { id, lines: linjer(varor) });

/** Kopplar korgen till den som är inloggad, så att kassan är ifylld och ordern hamnar på kontot. */
export const kopplaKund = (butik: Butik, id: string, kundtoken: string) =>
  andraKorg(butik, "cartBuyerIdentityUpdate", "$id: ID!, $kopare: CartBuyerIdentityInput!", "cartId: $id, buyerIdentity: $kopare", { id, kopare: { customerAccessToken: kundtoken, countryCode: butik.land ?? "SE" } });

export const andraRad = (butik: Butik, id: string, radId: string, antal: number, variantId?: string) =>
  antal > 0
    ? andraKorg(butik, "cartLinesUpdate", "$id: ID!, $lines: [CartLineUpdateInput!]!", "cartId: $id, lines: $lines", { id, lines: [{ id: radId, quantity: antal, ...(variantId ? { merchandiseId: variantId } : {}) }] })
    : andraKorg(butik, "cartLinesRemove", "$id: ID!, $radIds: [ID!]!", "cartId: $id, lineIds: $radIds", { id, radIds: [radId] });
