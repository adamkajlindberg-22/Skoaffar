import type { Hyllpar, Skotyp } from "@kardua/passform";
import type { Fargnyckel, Materialnyckel, Motiv, Sko, Underlag, Vader, Vitbild } from "@kardua/shopify";
import type { Hyllform, Hyllsko } from "./kund";
import { lasBild } from "./lasbild";
import { ryms } from "./vitbild";

export { franButik, innermatt, tolkaGanger, tolkaPris, tolkaStorlek } from "@kardua/shopify";

/** Sorterna man kan ställa på hyllan utan att skon är köpt här. Varje sort lånar ett friställt foto. */
export const sorter = {
  sneaker: { form: "lag", gar: ["gata", "kullersten", "inne"], foto: { konjak: "omvag", vit: "kvarter", svart: "sent", marin: "kaj" } },
  kanga: { form: "hog", gar: ["gata", "kullersten", "gras", "sno"], foto: { brun: "backe", konjak: "trapp" } },
  stovel: { form: "skaft", gar: ["gata", "kullersten", "gras", "sno"], foto: { konjak: "alle", gron: "pol" } },
  loafer: { form: "lag", gar: ["gata", "inne"], foto: { vinrod: "foaje" } },
  finsko: { form: "lag", gar: ["gata", "inne"], foto: { svart: "mote" } },
  ballerina: { form: "ballerina", gar: ["gata", "inne"], foto: { vinrod: "torg", svart: "vals" } },
  pump: { form: "hel", gar: ["inne"], foto: { svart: "premiar" } },
  lopsko: { form: "hel", gar: ["gata", "gras", "inne"], foto: { gra: "varv" } },
  sandal: { form: "lag", gar: ["gata", "gras"], foto: { beige: "brygga" } },
  toffla: { form: "lag", gar: ["inne"], foto: { gra: "sondag" } },
} as const satisfies Partial<Record<Skotyp, { form: Hyllform; /** Där sorten brukar gå. */ gar: Underlag[]; foto: Partial<Record<Fargnyckel, string>> }>>;
export type Sort = keyof typeof sorter;

/** Sorten på skon. Äldre skor på hyllan har den inte sparad, och då läses den ur fotot de lånade. null när vi inte vet. */
export const sortenAv = (s: Pick<Hyllsko, "bild" | "typ">): Skotyp | null =>
  s.typ ?? (Object.keys(sorter) as Sort[]).find((k) => Object.values(sorter[k].foto).some((n) => s.bild === `/bilder/${n}-fri.webp`)) ?? null;

/** Färgen, på samma sätt. null för egna foton. */
export const fargenAv = (s: Pick<Hyllsko, "bild" | "farg">): Fargnyckel | null =>
  s.farg ?? Object.values(sorter).flatMap((x) => Object.entries(x.foto) as [Fargnyckel, string][]).find(([, n]) => s.bild === `/bilder/${n}-fri.webp`)?.[0] ?? null;

/** Vad hyllan visar innan man har ställt dit något eget: våra egna foton, inte skor ur butiken. Talen är exempel. */
const exemplen = [
  { id: "omvag", form: "lag", typ: "sneaker", pris: 1299, forut: 48, vader: ["torrt", "varme"], underlag: ["gata", "kullersten", "inne"] },
  { id: "sent", form: "lag", typ: "sneaker", pris: 1199, forut: 112, vader: ["torrt", "regn"], underlag: ["gata", "kullersten", "inne"] },
  { id: "backe", form: "hog", typ: "kanga", pris: 1799, forut: 31, vader: ["regn", "slask", "minusgrader"], underlag: ["gata", "kullersten", "sno", "gras"] },
  { id: "kvarter", form: "lag", typ: "sneaker", pris: 1199, forut: 9, vader: ["torrt", "varme"], underlag: ["gata", "gras", "inne"] },
  { id: "vals", form: "ballerina", typ: "ballerina", pris: 899, forut: 4, vader: ["torrt", "varme"], underlag: ["inne", "gata"] },
  { id: "trapp", form: "hog", typ: "kanga", pris: 1799, forut: 0, vader: ["regn", "slask", "minusgrader"], underlag: ["gata", "sno", "gras"] },
] as const;
export type Exempelid = (typeof exemplen)[number]["id"];
export const exempelhylla = (namn: (id: Exempelid) => string): Hyllsko[] =>
  exemplen.map((s) => ({ ...s, vader: [...s.vader], underlag: [...s.underlag], id: `exempel-${s.id}`, handle: null, namn: namn(s.id), bild: `/bilder/${s.id}-fri.webp`, eu: 42, material: "lader", burna: [], vardad: null, paVag: s.id === "trapp", tillagd: "2026-11-01", svar: null }));

/** Exemplets år, så att Ditt skoår går att titta i innan man har egna skor på hyllan. */
export function exempelar(hylla: readonly Hyllsko[], nu: string): Hyllsko[] {
  const dag = (i: number) => { const d = new Date(`${nu}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - i); return d; };
  const dagarna = Array.from({ length: 196 }, (_, i) => dag(i));
  const skriv = (d: Date) => d.toISOString().slice(0, 10);
  const nar: Record<string, (d: Date, i: number) => boolean> = {
    "exempel-omvag": (d) => d.getUTCDay() === 5, "exempel-sent": (d, i) => (d.getUTCDay() === 1 && i % 2 === 0) || (d.getUTCDay() === 3 && i % 3 > 0), "exempel-backe": (d, i) => d.getUTCDay() === 6 && i % 3 === 0,
  };
  return hylla.map((s) => {
    const burna = dagarna.filter((d, i) => nar[s.id]?.(d, i)).map(skriv).sort();
    return { ...s, burna, forut: Math.max(0, s.forut - burna.length), tillagd: skriv(dag(s.id === "exempel-vals" ? 124 : 210)) };
  });
}

/** Hyllan full av skor. Visas när en sko inte har något eget foto att fylla en sida med. */
export const HYLLFOTO = "/bilder/hyllan-fylld.webp";
/** Ett stort foto av skon. vitt: en produktbild på vit botten. motiv: var skon står i ett miljöfoto. fri: en friställd sko, som visas hel. */
export interface Helfoto { src: string; vitt?: Vitbild; motiv?: Motiv; fri?: true }

/** Skon i Ditt skoår: i sin miljö om den säljs här, annars kundens eget foto eller det sparade. andra ger ett annat foto av samma sko. */
export function fotoAv(s: Pick<Hyllsko, "bild" | "form" | "vitt">, vara?: Pick<Sko, "bilder">, andra = false): Helfoto {
  if (vara) {
    const { bilder: b } = vara, nara = andra ? b.nara[0] : undefined;
    if (nara) return { src: nara.src, vitt: nara.vitt, motiv: nara.motiv };
    /* Paret i sin miljö, om det får plats när fotot beskärs till en nästan kvadratisk sida. */
    const par = !andra && b.par !== b.kort && (!b.motiv || (b.motiv.par ? ryms(b.motiv.par, 0.9) > 0.8 : false));
    return par ? { src: b.par, motiv: b.motiv?.par } : { src: b.kort, vitt: b.vitt, motiv: b.motiv?.kort };
  }
  if (!s.bild) return { src: HYLLFOTO };
  /* Våra egna friställda bilder har alltid ett helt foto bredvid sig. Leverantörens har det inte. */
  if (/^\/bilder\/.+-fri\.webp$/.test(s.bild)) return { src: s.bild.replace(/-fri\.webp$/, ".webp") };
  return s.form ? { src: s.bild, fri: true } : { src: s.bild, vitt: s.vitt ?? undefined };
}

/** Vädret man väljer mellan för skor som inte är köpta här. Vi gissar aldrig vad de tål. */
export const vaderval = ["torrt", "varme", "regn", "slask", "minusgrader"] as const satisfies readonly Vader[];

/** Var de olika sorterna går, för skor där vi inte har fått veta det. Ett eget foto säger inget om sorten, så där räknar vi bara med gatan. */
export const garPa: Record<Hyllform, Underlag[]> = { lag: ["gata", "kullersten", "inne"], hog: ["gata", "kullersten", "gras", "sno"], ballerina: ["gata", "inne"], hel: ["gata", "inne"], skaft: ["gata", "kullersten", "gras", "sno"] };
/** Snön räknas bara med om kunden har sagt att skon klarar kylan. */
const gar = (form: Hyllform | null, vader: readonly string[]): Underlag[] => (form ? garPa[form] : ["gata" as const]).filter((u) => u !== "sno" || vader.includes("minusgrader"));
/** Skon så som packningen räknar på den. */
export const tillResa = (s: Hyllsko) => ({ ...somPar(s), underlag: s.underlag.length ? s.underlag : underlagFor(s), sko: s });
/** Sorten vet mer än formen: en toffel och en sneaker är båda låga, men bara den ena går på gatan. */
export const underlagFor = (s: Pick<Hyllsko, "typ" | "form" | "vader">): Underlag[] => (s.typ && s.typ in sorter ? sorter[s.typ as Sort].gar.filter((u) => u !== "sno" || s.vader.includes("minusgrader")) : gar(s.form, s.vader));

export const somPar = (s: Hyllsko): Hyllpar => ({ ...s, forut: s.forut ?? 0 });
export type { Materialnyckel };

/** Gör fotot litet nog att spara i webbläsaren. Plats och tid ur kameran följer inte med. */
export async function krympFoto(fil: File, langsta = 760): Promise<string> {
  const b = await lasBild(fil);
  const k = Math.min(1, langsta / Math.max(b.width, b.height));
  const c = document.createElement("canvas");
  c.width = Math.round(b.width * k);
  c.height = Math.round(b.height * k);
  c.getContext("2d")!.drawImage(b, 0, 0, c.width, c.height);
  b.close();
  return c.toDataURL("image/jpeg", 0.82);
}
