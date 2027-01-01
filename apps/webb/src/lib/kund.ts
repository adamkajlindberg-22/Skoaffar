"use client";

import { stadaHyllsko, stadaLista, stadaPerson, stadaSvep, type Fotpar, type Passvar, type Skotyp } from "@kardua/passform";
import type { Fargnyckel, Friform, Vitbild } from "@kardua/shopify";
import { useMemo } from "react";
import { skapaForrad, useForrad } from "./lager";

export interface Person {
  id: string;
  namn: string;
  par: Fotpar;
  uppdaterad: string;
}

export type Hyllform = Friform;

export interface Hyllsko {
  id: string;
  handle: string | null;
  namn: string;
  bild: string | null;
  /** Vilken form bilden har: en friställd sko, eller ett eget foto när form saknas. */
  form: Hyllform | null;
  /** Finns när bilden är en produktbild på vit botten: var skon står i den. */
  vitt?: Vitbild | null;
  /** Sorten, för snörena och luften framför tån. Den finns kvar när skon har slutat säljas. */
  typ?: Skotyp | null;
  farg?: Fargnyckel | null;
  eu: number | null;
  /** Skons längd inuti i mm, när den är uppmätt. Saknas för skor som inte är köpta här. */
  inre?: number | null;
  pris: number | null;
  material: string;
  vader: string[];
  underlag: string[];
  /** Datum (ÅÅÅÅ-MM-DD) för varje gång skon burits. */
  burna: string[];
  /** Gånger skon burits innan den ställdes på hyllan. */
  forut: number;
  /** Senaste gången skon sköttes om. */
  vardad: string | null;
  paVag: boolean;
  /** Dagen skorna kom hem, för skor köpta här. Från den räknas öppet köp. */
  kom?: string | null;
  tillagd: string;
  svar: Passvar | null;
}

export interface Kund {
  personer: Person[];
  aktiv: string | null;
  hylla: Hyllsko[];
  svep: { handle: string; ja: boolean }[];
  stad: string | null;
}

export const tomKund: Kund = { personer: [], aktiv: null, hylla: [], svep: [], stad: null };
const tomSko = { bild: null, form: null, underlag: [], forut: 0, svar: null };
export function stadaKund(k: Kund): Kund {
  const personer = stadaLista(k.personer, (p) => stadaPerson(p, { namn: "Du" })) as Person[];
  return { ...k, personer, aktiv: personer.some((p) => p.id === k.aktiv) ? k.aktiv : (personer[0]?.id ?? null), hylla: stadaLista(k.hylla, (s) => stadaHyllsko(s, tomSko)) as unknown as Hyllsko[], svep: stadaSvep(k.svep), stad: typeof k.stad === "string" ? k.stad : null };
}
export const kundforrad = skapaForrad<Kund>("kund.v1", tomKund, false, [], stadaKund);

export const useKund = () => useForrad(kundforrad);
export const useFotpass = (): Person | null => {
  const { personer, aktiv } = useKund();
  return personer.find((p) => p.id === aktiv) ?? personer[0] ?? null;
};

/** Namnet när det finns fler än en att välja på. Med ett enda fotpass är det alltid kundens eget. */
export const useVems = (): string => {
  const flera = useKund().personer.length > 1;
  const pass = useFotpass();
  return flera && pass ? pass.namn : "Du"; // "You" när passet gjordes på engelska
};

export const nyttId = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);
export const idag = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Utan konto ryms ett fotpass och tre skor på hyllan. */
export const GRANS_UTAN_KONTO = { personer: 1, hylla: 3 } as const;

/** valj: false sparar en väns mått utan att de tar över. Butiken fortsätter att räkna på kundens egna fötter. */
export function sparaPerson(person: Omit<Person, "id" | "uppdaterad"> & { id?: string }, { valj = true } = {}): string {
  const id = person.id ?? nyttId();
  const ny: Person = { ...person, id, uppdaterad: new Date().toISOString() };
  kundforrad.skriv((k) => ({ ...k, aktiv: valj ? id : (k.aktiv ?? k.personer[0]?.id ?? id), personer: k.personer.some((p) => p.id === id) ? k.personer.map((p) => (p.id === id ? ny : p)) : [...k.personer, ny] }));
  return id;
}

export const taBortPerson = (id: string) =>
  kundforrad.skriv((k) => {
    const personer = k.personer.filter((p) => p.id !== id);
    return { ...k, personer, aktiv: k.aktiv === id ? (personer[0]?.id ?? null) : k.aktiv };
  });

/** Lägger tillbaka ett fotpass som togs bort av misstag. */
export const aterstallPerson = (p: Person) => kundforrad.skriv((k) => (k.personer.some((x) => x.id === p.id) ? k : { ...k, aktiv: p.id, personer: [...k.personer, p] }));

export const valjPerson = (id: string) => kundforrad.skriv((k) => ({ ...k, aktiv: id }));

export const laggPaHyllan = (sko: Partial<Hyllsko> & Pick<Hyllsko, "namn">): string => {
  const id = nyttId();
  kundforrad.skriv((k) => ({
    ...k,
    hylla: [...k.hylla, { handle: null, bild: null, form: null, typ: null, farg: null, eu: null, pris: null, material: "lader", vader: [], underlag: [], burna: [], forut: 0, vardad: null, paVag: false, tillagd: idag(), svar: null, ...sko, id }],
  }));
  return id;
};

export const andraHyllsko = (id: string, andra: Partial<Hyllsko> | ((s: Hyllsko) => Partial<Hyllsko>)) =>
  kundforrad.skriv((k) => ({ ...k, hylla: k.hylla.map((s) => (s.id === id ? { ...s, ...(typeof andra === "function" ? andra(s) : andra) } : s)) }));

/** Skorna har kommit hem. Öppet köp och skötseln räknas från den dagen, inte från köpet. */
export const framme = (dag = idag()): Partial<Hyllsko> => ({ paVag: false, kom: dag, tillagd: dag });

export const taBortHyllsko = (id: string) => kundforrad.skriv((k) => ({ ...k, hylla: k.hylla.filter((s) => s.id !== id) }));

/** Skorna kunden har gillat, i Svep eller på skons sida. */
export function useGillade(): string[] {
  const { svep } = useKund();
  return useMemo(() => svep.filter((s) => s.ja).map((s) => s.handle), [svep]);
}
/* Så många svep ryms i kontot. De äldsta som man inte gillade glöms först. */
const SVEP_RYMS = 1500;
export function medSvep(svep: Kund["svep"], handle: string, ja: boolean): Kund["svep"] {
  const nya = [...svep.filter((s) => s.handle !== handle), { handle, ja }];
  if (nya.length <= SVEP_RYMS) return nya;
  const i = nya.findIndex((s) => !s.ja);
  return nya.filter((_, n) => n !== Math.max(0, i));
}
export const gilla = (handle: string, ja: boolean) =>
  kundforrad.skriv((k) => ({ ...k, svep: ja ? medSvep(k.svep, handle, true) : k.svep.filter((s) => s.handle !== handle) }));
