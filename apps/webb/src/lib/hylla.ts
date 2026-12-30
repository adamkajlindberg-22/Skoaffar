import type { Hyllpar, Skotyp } from "@kardua/passform";
import type { Fargnyckel, Materialnyckel, Sko, Underlag, Vader } from "@kardua/shopify";
import type { Hyllform, Hyllsko } from "./kund";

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

/** Skons uppmätta längd inuti i en viss storlek. */
export const innermatt = (sko: Pick<Sko, "storlekar">, eu: number | null) => sko.storlekar.find((s) => s.eu === eu)?.matt?.inreLangd ?? null;

/** Storleken så som kunden skriver den: 42, 42,5 eller 42.5. */
export function tolkaStorlek(text: string): number | null {
  const n = Math.round(Number(text.replace(",", ".").trim()) * 2) / 2;
  return n >= 15 && n <= 55 ? n : null;
}

/** En sko ur butiken, så som den ställs på hyllan. */
export const franButik = (sko: Sko, eu: number | null = null): Pick<Hyllsko, "handle" | "namn" | "bild" | "form" | "vitt" | "typ" | "farg" | "pris" | "material" | "vader" | "underlag" | "eu" | "inre"> => ({
  eu, inre: innermatt(sko, eu), handle: sko.handle, namn: sko.namn.slice(0, 80), typ: sko.typ, farg: sko.farg, bild: sko.bilder.fri ?? sko.bilder.kort, form: sko.bilder.fri ? sko.bilder.form : null, vitt: sko.bilder.fri ? null : (sko.bilder.vitt ?? null),
  pris: (sko.storlekar.find((s) => s.eu === eu)?.pris ?? sko.pris).belopp, material: sko.material.ovandel ?? "annat", vader: [...sko.vader], underlag: [...sko.underlag],
});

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

/** Ett helt foto av skon: i sin miljö om den är köpt här, annars kundens eget eller det lånade. andra ger ett annat foto av samma sko. */
export function fotoAv(s: Pick<Hyllsko, "bild">, vara?: Sko, andra = false): string {
  if (vara) return andra ? (vara.bilder.nara[0]?.src ?? vara.bilder.kort) : vara.bilder.par;
  return s.bild?.replace(/-fri\.webp$/, ".webp") ?? "/bilder/hyllan-fylld.webp";
}

/** Vädret man väljer mellan för skor som inte är köpta här. Vi gissar aldrig vad de tål. */
export const vaderval = ["torrt", "varme", "regn", "slask", "minusgrader"] as const satisfies readonly Vader[];

/** Var de olika sorterna går, för skor där vi inte har fått veta det. Ett eget foto säger inget om sorten, så där räknar vi bara med gatan. */
export const garPa: Record<Hyllform, Underlag[]> = { lag: ["gata", "kullersten", "inne"], hog: ["gata", "kullersten", "gras", "sno"], ballerina: ["gata", "inne"], hel: ["gata", "inne"], skaft: ["gata", "kullersten", "gras", "sno"] };
/** Snön räknas bara med om kunden har sagt att skon klarar kylan. */
export const gar = (form: Hyllform | null, vader: readonly string[]): Underlag[] => (form ? garPa[form] : ["gata" as const]).filter((u) => u !== "sno" || vader.includes("minusgrader"));
/** Skon så som packningen räknar på den. */
export const tillResa = (s: Hyllsko) => ({ ...somPar(s), underlag: s.underlag.length ? s.underlag : sortensGar(s) ?? gar(s.form, s.vader), sko: s });
const sortensGar = (s: Hyllsko): Underlag[] | null => (s.typ && s.typ in sorter ? sorter[s.typ as Sort].gar.filter((u) => u !== "sno" || s.vader.includes("minusgrader")) : null);

export const somPar = (s: Hyllsko): Hyllpar => ({ ...s, forut: s.forut ?? 0 });
export type { Materialnyckel };

/** Gör fotot litet nog att spara i webbläsaren. Plats och tid ur kameran följer inte med. */
export async function krympFoto(fil: File, langsta = 900): Promise<string> {
  const b = await createImageBitmap(fil, { imageOrientation: "from-image" });
  const k = Math.min(1, langsta / Math.max(b.width, b.height));
  const c = document.createElement("canvas");
  c.width = Math.round(b.width * k);
  c.height = Math.round(b.height * k);
  c.getContext("2d")!.drawImage(b, 0, 0, c.width, c.height);
  b.close();
  return c.toDataURL("image/jpeg", 0.82);
}
