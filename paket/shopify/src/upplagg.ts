import { exempelskor } from "./exempel";
import { METAFALT } from "./storefront";
import type { Helsko } from "./typer";
import { FARGER, LASTER, MATERIAL, SKOTYPER, UNDERLAG, VADER } from "./varden";

/**
 * Det som läggs in i Shopify: fälten sajten läser och några exempelskor som utkast.
 * Resultatet ligger i upplagg.json, som testet håller lika med koden. Ordningen står i docs/skor-i-shopify.md.
 */

export { METAFALT };
const NAMNRYMD = "kardua";

const ettAv = (val: string[]) => ({ type: "single_line_text_field", val });
const fleraAv = (val?: string[]) => ({ type: "list.single_line_text_field", val });

type Falt = { namn: string; hjalp: string; type: string; val?: string[] };
const FALT: Record<(typeof METAFALT)[number] | "for_material", Falt> = {
  skotyp: { namn: "Skotyp", hjalp: "Krävs. Utan skotyp visas inte skon på sajten.", ...ettAv(SKOTYPER) },
  innermatt: { namn: "Innermått", hjalp: 'Millimeter per EU-storlek: {"42":{"langd":280,"bredd":101,"kalla":"leverantor"}}. Bara mått ni har fått eller mätt.', type: "json" },
  last: { namn: "Läst", hjalp: "Hur bred skon är.", ...ettAv(LASTER) },
  farg: { namn: "Färg", hjalp: "Skons huvudfärg.", ...ettAv(FARGER) },
  farggrupp: { namn: "Färggrupp", hjalp: "Samma ord på alla färger av en modell, till exempel omvag. Då går det att byta färg på skons sida.", type: "single_line_text_field" },
  material_ovandel: { namn: "Ovandel", hjalp: "Krävs enligt lag.", ...ettAv(MATERIAL) },
  material_foder: { namn: "Foder och innersula", hjalp: "Krävs enligt lag.", ...ettAv(MATERIAL) },
  material_yttersula: { namn: "Yttersula", hjalp: "Krävs enligt lag.", ...ettAv(MATERIAL) },
  material_snoren: { namn: "Snören", hjalp: "Lämna tomt om skon saknar snören.", ...ettAv(MATERIAL) },
  klackhojd: { namn: "Klackhöjd", hjalp: "Hela millimeter.", type: "number_integer" },
  underlag: { namn: "Underlag", hjalp: "Det skon är gjord för.", ...fleraAv(UNDERLAG) },
  vader: { namn: "Väder", hjalp: "Det skon tål.", ...fleraAv(VADER) },
  fri_bild: { namn: "Friställd bild", hjalp: "Skon från sidan på genomskinlig botten (PNG), tätt beskuren. Visas på kundens skohylla.", type: "file_reference" },
  leveransdagar: { namn: "Leveransdagar", hjalp: "Två tal: minst och högst antal vardagar.", type: "list.number_integer" },
  lagsta_pris_30: { namn: "Lägsta pris 30 dagar", hjalp: "Krävs när priset är sänkt. Utan det visas inte rabatten.", type: "number_decimal" },
  tillverkare: { namn: "Tillverkare", hjalp: 'Krävs enligt lag: {"namn":"","adress":"","epost":""}', type: "json" },
  ansvarig_eu: { namn: "Ansvarig i EU", hjalp: 'Krävs enligt lag: {"namn":"","adress":"","epost":""}', type: "json" },
  skovard: { namn: "Skovård", hjalp: "Vårdvarornas handle, till exempel kram.", ...fleraAv() },
  modell_dag: { namn: "Lampan: dagsljus", hjalp: "Bild på skon. Samma plats och beskärning som röntgenbilden.", type: "file_reference" },
  modell_rontgen: { namn: "Lampan: röntgen", hjalp: "Röntgenbild. Samma plats och beskärning som dagsljusbilden.", type: "file_reference" },
  granser: { namn: "Passformens gränser", hjalp: "Två tal i millimeter. Fylls i först när minst 20 kunder har svarat på hur skon satt.", type: "json" },
  exempel: { namn: "Exempel", hjalp: "Påhittad sko. Visas som exempel, går inte att betala och försvinner när sajten öppnar.", type: "boolean" },
  for_material: { namn: "Vårdar material", hjalp: "Bara för skovård: materialen varan passar till.", ...fleraAv(MATERIAL) },
};

export const faltdefinitioner = Object.entries(FALT).map(([key, f]) => ({
  namespace: NAMNRYMD,
  key,
  name: f.namn,
  description: f.hjalp,
  ownerType: "PRODUCT" as const,
  type: f.type,
  access: { storefront: "PUBLIC_READ" as const },
  ...(f.type === "file_reference" ? { validations: [{ name: "file_type_options", value: '["Image"]' }] } : f.val ? { validations: [{ name: "choices", value: JSON.stringify(f.val) }] } : {}),
}));

/** Fyra räcker för att prova allt: en med lampa, en känga, en ballerina och en som saknar innermått. */
export const provskor: Helsko[] = ["omvag", "backe", "torg", "trapp"].map((h) => exempelskor.find((s) => s.handle === h)!);

const filnamn = (adress: string) => adress.split("/").at(-1)!;

/** En exempelsko så som Shopify vill ha den. Alltid ett utkast, och uppgifter som saknas skickas inte. */
export function tillProdukt(sko: Helsko) {
  const innermatt = Object.fromEntries(sko.storlekar.flatMap(({ matt: m }) => (m && m.kalla !== "raknad" ? [[m.eu, { langd: m.inreLangd, bredd: m.inreBredd, kalla: m.kalla }]] : [])));
  const varden: Partial<Record<keyof typeof FALT, unknown>> = {
    exempel: true,
    skotyp: sko.typ,
    innermatt: Object.keys(innermatt).length ? innermatt : null,
    last: sko.last,
    farg: sko.farg,
    material_ovandel: sko.material.ovandel,
    material_foder: sko.material.foder,
    material_yttersula: sko.material.yttersula,
    material_snoren: sko.material.snoren,
    klackhojd: sko.klackMm,
    underlag: sko.underlag,
    vader: sko.vader,
    leveransdagar: sko.leveransdagar,
    skovard: sko.skovard,
  };
  return {
    input: {
      handle: `exempel-${sko.handle}`,
      title: sko.namn,
      descriptionHtml: `<p>${sko.beskrivning.sv}</p>`,
      productType: sko.rubrik.sv,
      vendor: "Exempel",
      status: "DRAFT" as const,
      tags: ["exempel"],
      productOptions: [{ name: "Storlek", values: sko.storlekar.map((s) => ({ name: String(s.eu) })) }],
      /* Inget antal hittas på. Lagret räknas inte, och en storlek som ska visas som slut räknas men får aldrig något saldo. */
      variants: sko.storlekar.map((s) => ({
        optionValues: [{ optionName: "Storlek", name: String(s.eu) }],
        price: sko.pris.belopp.toFixed(2),
        inventoryPolicy: "DENY" as const,
        inventoryItem: { tracked: !s.iLager },
      })),
      metafields: Object.entries(varden).flatMap(([key, v]) => (v == null ? [] : [{ namespace: NAMNRYMD, key, type: FALT[key as keyof typeof FALT].type, value: typeof v === "string" ? v : JSON.stringify(v) }])),
    },
    bilder: [{ fil: filnamn(sko.bilder.kort), alt: sko.alt.sv }, { fil: filnamn(sko.bilder.par), alt: "" }],
    lampbilder: sko.bilder.rontgen ? [{ key: "modell_dag", fil: filnamn(sko.bilder.dag) }, { key: "modell_rontgen", fil: filnamn(sko.bilder.rontgen) }] : [],
    engelska: { body_html: `<p>${sko.beskrivning.en}</p>`, product_type: sko.rubrik.en },
  };
}

export const FALTMUTATION = `mutation Falt($definition: MetafieldDefinitionInput!) { metafieldDefinitionCreate(definition: $definition) { createdDefinition { id key } userErrors { field message code } } }`;
export const SKOMUTATION = `mutation Sko($identifier: ProductSetIdentifiers!, $input: ProductSetInput!) { productSet(identifier: $identifier, input: $input, synchronous: true) { product { id handle status variants(first: 60) { nodes { id title } } } userErrors { field message code } } }`;

export const upplagg = { faltmutation: FALTMUTATION, falt: faltdefinitioner, skomutation: SKOMUTATION, skor: provskor.map(tillProdukt) };
