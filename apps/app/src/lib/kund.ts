import type { Fotpar, Vaderlage } from "@kardua/passform";
import { idag } from "./datum";
import { skapaForrad, useForrad } from "./forrad";
import type { Stad } from "./stader";

export interface Person {
  id: string;
  par: Fotpar;
  uppdaterad: string;
}

export interface Hyllsko {
  id: string;
  /** Skon i butiken. null för skor kunden lagt till själv. */
  handle: string | null;
  namn: string;
  /** Eget foto, sparat som filnamn i appens mapp. Se foto.ts. */
  foto: string | null;
  eu: number | null;
  pris: number | null;
  material: string;
  vader: string[];
  /** Datum (ÅÅÅÅ-MM-DD) för varje dag skon burits. */
  burna: string[];
  /** Senaste gången skon sköttes om. */
  vardad: string | null;
  paVag: boolean;
  tillagd: string;
}

export interface Kund {
  fotpass: Person | null;
  hylla: Hyllsko[];
  stad: Stad | null;
  /** Vädret kunden valt själv. Gäller bara den dag det valdes. */
  egetVader: { dag: string; lage: Vaderlage } | null;
  avisering: boolean;
}

const tomKund: Kund = { fotpass: null, hylla: [], stad: null, egetVader: null, avisering: false };
export const kundforrad = skapaForrad<Kund>("kund.v1", tomKund);
export const useKund = () => useForrad(kundforrad);
export const useFotpass = (): Person | null => useKund().fotpass;

export const nyttId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export const sparaFotpass = (par: Fotpar) => kundforrad.skriv((k) => ({ ...k, fotpass: { id: k.fotpass?.id ?? nyttId(), par, uppdaterad: new Date().toISOString() } }));
export const taBortFotpass = () => kundforrad.skriv((k) => ({ ...k, fotpass: null }));

export function laggPaHyllan(sko: Partial<Hyllsko> & Pick<Hyllsko, "namn">): string {
  const id = nyttId();
  kundforrad.skriv((k) => ({
    ...k,
    hylla: [...k.hylla, { handle: null, foto: null, eu: null, pris: null, material: "lader", vader: [], burna: [], vardad: null, paVag: false, tillagd: idag(), ...sko, id }],
  }));
  return id;
}

export const andraHyllsko = (id: string, andra: (s: Hyllsko) => Partial<Hyllsko>) =>
  kundforrad.skriv((k) => ({ ...k, hylla: k.hylla.map((s) => (s.id === id ? { ...s, ...andra(s) } : s)) }));
export const taBortHyllsko = (id: string) => kundforrad.skriv((k) => ({ ...k, hylla: k.hylla.filter((s) => s.id !== id) }));

/** Ett par om dagen: trycker man två gånger räknas det ändå som en. */
export const taPa = (id: string, dag = idag()) => andraHyllsko(id, (s) => (s.burna.includes(dag) ? {} : { burna: [...s.burna, dag].sort() }));
export const angraTaPa = (id: string, dag = idag()) => andraHyllsko(id, (s) => ({ burna: s.burna.filter((d) => d !== dag) }));
