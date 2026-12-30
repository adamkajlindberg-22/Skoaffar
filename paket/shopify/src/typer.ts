import type { Granser, Last, Skostorlek, Skotyp } from "@kardua/passform";

export type Sprak = "sv" | "en";
export type Flertext = Record<Sprak, string>;

export type Kategori = "sneakers" | "kangor" | "ballerinor" | "loafers" | "pumps" | "lopskor" | "stovlar" | "finskor" | "sandaler" | "tofflor";
export type Underlag = "gata" | "kullersten" | "gras" | "sno" | "inne";
export type Vader = "torrt" | "regn" | "slask" | "minusgrader" | "varme";
export type Materialnyckel = "lader" | "mocka" | "textil" | "gummi" | "vaxad_bomull" | "annat";
export type Fargnyckel = "konjak" | "vit" | "svart" | "marin" | "brun" | "vinrod" | "gra" | "gron" | "beige";

export interface Pris {
  belopp: number;
  valuta: string;
}

export interface Storlek {
  eu: number;
  variantId: string;
  iLager: boolean;
  /** Skons mått inuti. null betyder att leverantören inte har lämnat något. */
  matt: Skostorlek | null;
  /** Bara när storleken kostar något annat än skons pris. */
  pris?: Pris;
  /** Streckkoden, för sökmotorer. */
  ean?: string;
}

export interface Tillverkare {
  namn: string;
  adress: string;
  epost: string;
}

/** lag: låg sko. hog: ett par kängor. ballerina: låg ballerina. hel: sko upp till fotleden. skaft: stövel. */
export type Friform = "lag" | "hog" | "ballerina" | "hel" | "skaft";

/** Var skon står i en bild på vit botten, i andelar av bilden. form: bildens bredd delat med höjden. ljus: hur mycket ljusare bilden ska bli för att botten ska vara helt vit. */
export interface Vitbild { x: number; y: number; b: number; h: number; form: number; ljus: number }
/** Var motivet står i ett miljöfoto, i andelar av bilden, så att skon inte hamnar utanför när fotot beskärs. */
export interface Motiv { x: number; y: number; b: number; h: number; form: number }
export interface Foto { src: string; text: Flertext; bredd?: number; hojd?: number; vitt?: Vitbild; motiv?: Motiv }

/** Det listor, sökning och verktyg behöver veta om en sko. Skons egen sida har mer, se Helsko. */
export interface Sko {
  id: string;
  handle: string;
  namn: string;
  kategori: Kategori;
  typ: Skotyp;
  /** null när leverantören inte har lämnat uppgiften. Gissa aldrig. */
  last: Last | null;
  farg: Fargnyckel | null;
  rubrik: Flertext;
  alt: Flertext;
  pris: Pris;
  /** Ordinarie pris när varan är nedsatt. */
  forePris: Pris | null;
  /** Lägsta priset de senaste 30 dagarna. Måste visas när varan är nedsatt. */
  lagstaPris30: Pris | null;
  storlekar: Storlek[];
  material: { ovandel: Materialnyckel | null; foder: Materialnyckel | null; yttersula: Materialnyckel | null; snoren: Materialnyckel | null };
  underlag: Underlag[];
  vader: Vader[];
  klackMm: number | null;
  leveransdagar: readonly [min: number, max: number] | null;
  leverantor: string;
  skovard: string[];
  /** Samma modell i andra färger. */
  syskon: string[];
  /** Det som håller ihop färgerna: fältet farggrupp, eller produkten när alla färger ligger i den. */
  grupp?: string | null;
  /**
   * fri: skon friställd på genomskinlig botten, till Skohyllan. null när det bara finns foton. form: hur den friställda bilden är beskuren. nara: övriga foton, med vad de visar.
   * vitt: finns när kort är en produktbild på vit botten. Då visas hela skon mot vår egen yta i stället för att beskäras.
   * motiv: var skon står i kort och par, när de är miljöfoton från en leverantör.
   */
  bilder: { kort: string; vitt?: Vitbild; motiv?: { kort?: Motiv; par?: Motiv }; dag: string; rontgen: string; par: string; fri: string | null; form: Friform | null; nara: Foto[] };
  modell: string | null;
  granser: Granser | null;
  omdomen: { antal: number; snitt: number } | null;
  /** Påhittad vara som visar hur butiken ser ut. Går aldrig att köpa. */
  exempel: boolean;
}

/** Skon med allt som står på dess egen sida. Det behövs inte i listorna, där det bara hade gjort sidorna tunga. */
export interface Helsko extends Sko {
  /** Ett stycke per rad. */
  beskrivning: Flertext;
  tillverkare: Tillverkare | null;
  ansvarigEu: Tillverkare | null;
}

/** Skon utan det som bara dess egen sida visar. */
export function latt({ beskrivning: _b, tillverkare: _t, ansvarigEu: _a, ...sko }: Helsko): Sko {
  return { ...sko, storlekar: sko.storlekar.map(({ ean: _e, ...x }) => x), bilder: { ...sko.bilder, nara: sko.bilder.nara.slice(0, 1) } };
}

export interface Vardvara {
  id: string;
  handle: string;
  namn: Flertext;
  varfor: Flertext;
  pris: Pris;
  variantId: string;
  material: Materialnyckel[];
  exempel: boolean;
}

export interface Korgrad {
  id: string;
  variantId: string;
  handle: string;
  namn: string;
  detalj: Flertext;
  eu: number | null;
  antal: number;
  pris: Pris;
  bild: string | null;
  leveransdagar: readonly [number, number] | null;
  leverantor: string;
  /** Storleken tog slut medan den låg i korgen. */
  slut?: boolean;
  /** Hela raden, efter rabatter. Saknas den är det priset gånger antalet. */
  summa?: Pris;
  kategori?: Kategori;
  /** Var skon står i en produktbild på vit botten. */
  vitt?: Vitbild;
}

export interface Korg {
  id: string;
  rader: Korgrad[];
  summa: Pris;
  /** Shopifys kassa. Saknas i exempelläget. */
  kassa: string | null;
  exempel: boolean;
  /** Shopify kunde inte göra riktigt som kunden ville. slut: storleken är slut. farre: det finns färre par än så. */
  varning?: "slut" | "farre";
}
