/**
 * Passformen. Samma uträkning på sajten, i appen och på servern.
 * Alla mått är i millimeter. Se docs/passform.md för varför gränserna ser ut som de gör.
 */

export type Sida = "vanster" | "hoger";
export type Matmetod = "linjal" | "foto" | "sko";
export type Kalla = "uppmatt" | "leverantor" | "tabell" | "raknad";
export type Skotyp = "sneaker" | "kanga" | "loafer" | "ballerina" | "pump" | "lopsko" | "stovel" | "finsko" | "sandal" | "toffla";
export type Last = "smal" | "normal" | "bred";
export type Passning = "klammer" | "tajt" | "sitter" | "rymlig" | "glappar";
export type Breddpassning = "smal" | "lagom" | "bred";
export type Passvar = "for_liten" | "lite_liten" | "perfekt" | "lite_stor" | "for_stor";
export type Granser = readonly [min: number, max: number];

export interface Fot {
  langd: number;
  bredd?: number;
  /** Mätfelet, plus eller minus så här många millimeter. */
  fel: number;
}

export interface Fotpar {
  vanster: Fot;
  hoger: Fot;
  metod: Matmetod;
}

export interface Skostorlek {
  eu: number;
  inreLangd: number;
  inreBredd?: number;
  kalla: Kalla;
}

export const MIN_MATT = 200;
export const MAX_MATT = 330;

/** Så stort är mätfelet för varje sätt att mäta. */
export const matfel: Record<Matmetod, number> = { linjal: 2, foto: 5, sko: 5 };

/** Så mycket luft framför tån som varje skotyp behöver. */
export const utrymme: Record<Skotyp, Granser> = {
  sneaker: [10, 15],
  kanga: [12, 18],
  loafer: [5, 10],
  ballerina: [4, 9],
  pump: [2, 6],
  lopsko: [12, 18],
  stovel: [12, 18],
  finsko: [10, 15],
  sandal: [6, 12],
  toffla: [6, 12],
};

const snorda: ReadonlySet<Skotyp> = new Set<Skotyp>(["sneaker", "kanga", "lopsko", "finsko"]);
/** Sorter som brukar ha snören. Används bara när vi inte vet något om just den skon. */
export const harSnoren = (typ: Skotyp): boolean => snorda.has(typ);

/** Steget mellan "sitter" och ytterlägena, åt båda hållen. */
const MARGINAL = 5;
/** Skillnad mellan fötterna då den kortare foten mår bra av ett inlägg. */
const INLAGG_FRAN = 5;
/** Så många svar behövs innan kundernas svar får flytta gränserna. */
export const SVAR_KRAVS = 20;

/** Skons längd inuti, räknad från EU-storleken. Används bara när riktigt mått saknas. */
export const raknadLangd = (eu: number): number => (eu * 20) / 3;

export function inreMatt(eu: number, langd?: number | null, bredd?: number | null, kalla: Kalla = "leverantor"): Skostorlek {
  if (langd == null) return { eu, inreLangd: raknadLangd(eu), kalla: "raknad" };
  return { eu, inreLangd: langd, inreBredd: bredd ?? undefined, kalla };
}

export function bedom(fot: Fot, sko: Skostorlek, typ: Skotyp, g: Granser = utrymme[typ]): Passning {
  const luft = sko.inreLangd - fot.langd;
  const [min, max] = g;
  if (luft < min - MARGINAL) return "klammer";
  if (luft < min) return "tajt";
  if (luft <= max) return "sitter";
  if (luft <= max + MARGINAL) return "rymlig";
  return "glappar";
}

/** Luften framför tån i hela millimeter, så som den visas för kunden. Med gränserna avrundas den åt samma håll som domen, så att siffran aldrig säger emot den. */
export function luftFramforTan(fot: Fot, sko: Skostorlek, g?: Granser): number {
  const luft = sko.inreLangd - fot.langd;
  return (g && luft < g[0] ? Math.floor(luft) : g && luft > g[1] ? Math.ceil(luft) : Math.round(luft)) + 0;
}

export interface LangstaFoten {
  sida: Sida | "lika";
  fot: Fot;
  skillnad: number;
  /** Den fot som behöver ett inlägg, om skillnaden är stor nog. */
  inlagg: Sida | null;
}

export function langstaFoten({ vanster, hoger }: Fotpar): LangstaFoten {
  const skillnad = Math.abs(vanster.langd - hoger.langd);
  const sida = skillnad === 0 ? "lika" : vanster.langd > hoger.langd ? "vanster" : "hoger";
  const inlagg = skillnad > INLAGG_FRAN ? (sida === "vanster" ? "hoger" : "vanster") : null;
  return { sida, fot: sida === "vanster" ? vanster : hoger, skillnad, inlagg };
}

export interface BastaStorlek {
  storlek: Skostorlek;
  passning: Passning;
  luft: number;
  sida: Sida | "lika";
  /** Andra storleken att visa när mätfelet är större än avståndet till nästa nivå. */
  alternativ: Skostorlek | null;
  osaker: boolean;
}

const rangordning: Partial<Record<Passning, number>> = { sitter: 0, rymlig: 1, tajt: 2 };

export function bastaStorlek(par: Fotpar, storlekar: readonly Skostorlek[], typ: Skotyp, g: Granser = utrymme[typ]): BastaStorlek | null {
  const { fot, sida } = langstaFoten(par);
  const [min, max] = g;
  const mitten = (min + max) / 2;
  const ordnade = [...storlekar].sort((a, b) => a.eu - b.eu);

  let basta: { index: number; passning: Passning; rang: number; avstand: number } | null = null;
  for (const [index, storlek] of ordnade.entries()) {
    const passning = bedom(fot, storlek, typ, g);
    const rang = rangordning[passning];
    if (rang === undefined) continue;
    const avstand = Math.abs(storlek.inreLangd - fot.langd - mitten);
    if (!basta || rang < basta.rang || (rang === basta.rang && avstand < basta.avstand)) basta = { index, passning, rang, avstand };
  }
  if (!basta) return null;

  const storlek = ordnade[basta.index]!;
  const luft = storlek.inreLangd - fot.langd;
  let alternativ: Skostorlek | null = null;
  // För liten sko är värre än för stor, så den större storleken går först när båda är möjliga.
  if (fot.fel > luft - min) alternativ = ordnade[basta.index + 1] ?? null;
  else if (fot.fel > max - luft) alternativ = ordnade[basta.index - 1] ?? null;

  return { storlek, passning: basta.passning, luft: luftFramforTan(fot, storlek), sida, alternativ, osaker: alternativ !== null };
}

/** Foten som bredden ska dömas på. Skon måste rymma den bredaste, som inte alltid är den längsta. */
export const bredasteFoten = ({ vanster, hoger }: Fotpar): Fot => ((hoger.bredd ?? 0) > (vanster.bredd ?? 0) ? hoger : vanster);

/** Bredden döms bara när både foten och skon är uppmätta. Annars säger vi inget. */
export function bedomBredd(fot: Fot, sko: Skostorlek, typ: Skotyp): Breddpassning | null {
  if (fot.bredd == null || sko.inreBredd == null || sko.kalla === "raknad" || sko.kalla === "tabell") return null;
  const slack = sko.inreBredd - fot.bredd;
  const tal = typ === "pump" || typ === "ballerina" ? 6 : 4;
  if (slack < -tal) return "smal";
  if (slack > 8) return "bred";
  return "lagom";
}

const svarsvikt: Record<Passvar, number> = { for_liten: 5, lite_liten: 2.5, perfekt: 0, lite_stor: -2.5, for_stor: -5 };

/** Gränserna för en viss sko, flyttade av svaren på "Hur satt den?" när de är tillräckligt många. */
export function granser(typ: Skotyp, svar: readonly Passvar[] = []): Granser {
  const [min, max] = utrymme[typ];
  if (svar.length < SVAR_KRAVS) return [min, max];
  const snitt = svar.reduce((summa, s) => summa + svarsvikt[s], 0) / svar.length;
  const flytt = Math.max(-min, Math.min(MARGINAL, Math.max(-MARGINAL, Math.round(snitt))));
  return [min + flytt, max + flytt];
}

/** Fotens längd, räknad baklänges från en sko kunden redan har. */
export function fotFranSko(eu: number, typ: Skotyp, satt: "tajt" | "sitter" | "rymlig", inreLangd?: number): Fot {
  const [min, max] = utrymme[typ];
  const luft = satt === "tajt" ? min - MARGINAL / 2 : satt === "rymlig" ? max + MARGINAL / 2 : (min + max) / 2;
  return { langd: Math.round(((inreLangd ?? raknadLangd(eu)) - luft) * 2) / 2, fel: matfel.sko };
}

/** Varför skon ska köpas i en annan storlek än den kunden brukar ha, räknat i sneakers. null när storleken är densamma. */
export type Storleksskal = "tatt" | "rymd" | "kort" | "lang";
const SKILLNAD = 2; // mm. Mindre än så skiljer sig skor av samma storlek alltid åt.
export function storleksskal(vanlig: number, sko: Skostorlek, typ: Skotyp): Storleksskal | null {
  if (sko.eu === vanlig) return null;
  const mitt = (t: Skotyp) => (utrymme[t][0] + utrymme[t][1]) / 2;
  const inuti = sko.inreLangd - raknadLangd(sko.eu), plats = mitt(typ) - mitt("sneaker");
  if (sko.eu > vanlig) return inuti < -SKILLNAD ? "kort" : plats > 0 ? "rymd" : null;
  return plats < 0 ? "tatt" : inuti > SKILLNAD ? "lang" : null;
}

/** Innersulan går att lägga linjalen mot, så den är säkrare än siffran i skon. Hur skon satt är fortfarande en känsla. */
const FEL_INNERSULA = 4;

/** Fotens längd, räknad från en innersula som kunden själv har mätt. */
export const fotFranInnersula = (langd: number, typ: Skotyp, satt: "tajt" | "sitter" | "rymlig"): Fot => ({ ...fotFranSko(0, typ, satt, langd), fel: FEL_INNERSULA });

/**
 * Ungefär samma storlek i Storbritannien och USA. Lästen räknas i engelska tum: UK = längden × 3 − 25, till närmaste halva storlek.
 * USA ligger en storlek över för herr och två och en halv för dam. Märkena skiljer sig åt, så talen visas alltid som ungefärliga.
 */
export function iAndraLander(eu: number): { uk: number; usHerr: number; usDam: number } {
  const uk = Math.round((raknadLangd(eu) / 25.4) * 6 - 50) / 2;
  return { uk, usHerr: uk + 1, usDam: uk + 2.5 };
}

/** Storleken i centimeter, som i Japan: fotens längd, uppåt till närmaste halva centimeter. */
export const iCentimeter = (fotMm: number): number => Math.ceil(fotMm / 5) / 2;

export type TolkatMatt = { ok: true; mm: number } | { ok: false; fel: "tomt" | "for_kort" | "for_langt" | "storlek" };

/** Läser det kunden skrev. Förstår millimeter, centimeter och när någon råkar skriva sin skostorlek. */
export function tolkaMatt(text: string): TolkatMatt {
  const traff = text.replace(",", ".").match(/(\d+(?:\.\d+)?)\s*(mm|cm)?/i);
  if (!traff?.[1]) return { ok: false, fel: "tomt" };
  const tal = Number(traff[1]);
  const enhet = traff[2]?.toLowerCase();
  if (!enhet && tal >= 34 && tal <= 50) return { ok: false, fel: "storlek" };
  const mm = enhet === "cm" || (!enhet && tal < 34) ? tal * 10 : tal;
  const rundat = Math.round(mm);
  if (rundat < MIN_MATT) return { ok: false, fel: "for_kort" };
  if (rundat > MAX_MATT) return { ok: false, fel: "for_langt" };
  return { ok: true, mm: rundat };
}

export const MIN_BREDD = 60;
export const MAX_BREDD = 140;
export type TolkadBredd = { ok: true; mm: number | null } | { ok: false; fel: "bredd" };

/** Fotens bredd över den bredaste delen. Frivillig: tomt är också ett svar, och då säger vi inget om bredden. */
export function tolkaBredd(text: string): TolkadBredd {
  if (!text.trim()) return { ok: true, mm: null };
  const traff = text.replace(",", ".").match(/(\d+(?:\.\d+)?)\s*(mm|cm)?/i);
  if (!traff?.[1]) return { ok: false, fel: "bredd" };
  const tal = Number(traff[1]);
  const enhet = traff[2]?.toLowerCase();
  const mm = Math.round(enhet === "cm" || (!enhet && tal < 20) ? tal * 10 : tal);
  return mm < MIN_BREDD || mm > MAX_BREDD ? { ok: false, fel: "bredd" } : { ok: true, mm };
}

/** Skillnaden mellan två skor, första minus andra. */
export function jamforSkor(a: Skostorlek, b: Skostorlek): { langd: number; bredd: number | null } {
  return {
    langd: Math.round(a.inreLangd - b.inreLangd) + 0,
    bredd: a.inreBredd == null || b.inreBredd == null ? null : Math.round(a.inreBredd - b.inreBredd) + 0,
  };
}

/** Storlekssiffran ritas lika bred som skons läst (typsnittets breddaxel). */
export const sifferbredd = (last: Last): 80 | 100 | 125 => (last === "smal" ? 80 : last === "bred" ? 125 : 100);

const heltal = Array.from({ length: 16 }, (_, i) => inreMatt(34 + i));
/** Den vanligaste storleken för en fot, när vi bara vet längden och ingen särskild sko är vald. */
export const storlekFor = (mm: number, typ: Skotyp): number | null => bastaStorlek({ vanster: { langd: mm, fel: matfel.linjal }, hoger: { langd: mm, fel: matfel.linjal }, metod: "linjal" }, heltal, typ)?.storlek.eu ?? null;
