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
}

export interface Tillverkare {
  namn: string;
  adress: string;
  epost: string;
}

/** lag: låg sko. hog: ett par kängor. ballerina: låg ballerina. hel: sko upp till fotleden. skaft: stövel. */
export type Friform = "lag" | "hog" | "ballerina" | "hel" | "skaft";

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
  beskrivning: Flertext;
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
  tillverkare: Tillverkare | null;
  ansvarigEu: Tillverkare | null;
  skovard: string[];
  /** Samma modell i andra färger. */
  syskon: string[];
  /** fri: skon friställd på genomskinlig botten, till Skohyllan. null när det bara finns foton. form: hur den friställda bilden är beskuren. nara: närbilder, med vad de visar. */
  bilder: { kort: string; dag: string; rontgen: string; par: string; fri: string | null; form: Friform | null; nara: { src: string; text: Flertext }[] };
  modell: string | null;
  granser: Granser | null;
  omdomen: { antal: number; snitt: number } | null;
  /** Påhittad vara som visar hur butiken ser ut. Går aldrig att köpa. */
  exempel: boolean;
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
}

export interface Korg {
  id: string;
  rader: Korgrad[];
  summa: Pris;
  /** Shopifys kassa. Saknas i exempelläget. */
  kassa: string | null;
  exempel: boolean;
}
