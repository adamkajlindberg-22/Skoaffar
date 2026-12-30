import { stadaHyllsko, stadaLista, stadaPerson, stadaSvep, type Fotpar, type Passvar, type Skotyp, type Vaderlage } from "@kardua/passform";
import type { Fargnyckel, Friform, Vitbild } from "@kardua/shopify";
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
  /** Skon ur butiken, så som den såg ut när den ställdes dit. Finns kvar när skon har slutat säljas. Samma fält som på sajten. */
  bild?: string | null;
  form?: Friform | null;
  vitt?: Vitbild | null;
  typ?: Skotyp | null;
  farg?: Fargnyckel | null;
  underlag?: string[];
  /** Skons längd inuti i mm, när den är uppmätt. */
  inre?: number | null;
  eu: number | null;
  pris: number | null;
  material: string;
  vader: string[];
  /** Datum (ÅÅÅÅ-MM-DD) för varje dag skon burits. */
  burna: string[];
  /** Gånger skon burits innan den ställdes på hyllan. Saknas på skor som lades till innan fältet fanns. */
  forut?: number;
  /** Senaste gången skon sköttes om. */
  vardad: string | null;
  paVag: boolean;
  /** Dagen skorna kom hem, för skor köpta här. Från den räknas öppet köp. */
  kom?: string | null;
  tillagd: string;
  /** Hur den satt, ur Provrundan. Saknas på skor som lades till innan frågan fanns. */
  svar?: Passvar | null;
}

/** Ett svar i Svep, eller Gilla på skons sida. Samma form som på sajten. */
export interface Svepsvar { handle: string; ja: boolean }

export interface Kund {
  fotpass: Person | null;
  hylla: Hyllsko[];
  stad: Stad | null;
  /** Vädret kunden valt själv. Gäller bara den dag det valdes. */
  egetVader: { dag: string; lage: Vaderlage } | null;
  avisering: boolean;
  svep: Svepsvar[];
}

export const tomKund: Kund = { fotpass: null, hylla: [], stad: null, egetVader: null, avisering: false, svep: [] };
export const stadaKund = (k: Kund): Kund => ({
  ...k, fotpass: stadaPerson(k.fotpass, {}), hylla: stadaLista(k.hylla, (s) => stadaHyllsko(s, { foto: null })) as unknown as Hyllsko[], svep: stadaSvep(k.svep),
  egetVader: typeof k.egetVader?.dag === "string" && typeof k.egetVader.lage === "string" ? k.egetVader : null, avisering: k.avisering === true,
});
export const kundforrad = skapaForrad<Kund>("kund.v1", tomKund, stadaKund);
/* Varje skärm läser bara sin del, så att ett svep inte ritar om skorna och en burna dag inte ritar om butiken. */
const useKund = <D,>(del: (k: Kund) => D): D => useForrad(kundforrad, del);
export const useFotpass = () => useKund((k) => k.fotpass);
export const useHylla = () => useKund((k) => k.hylla);
export const useHyllsko = (id: string | undefined) => useKund((k) => k.hylla.find((s) => s.id === id));
export const useStad = () => useKund((k) => k.stad);
export const useEgetVader = () => useKund((k) => k.egetVader);
export const useAvisering = () => useKund((k) => k.avisering);
export const useSvep = () => useKund((k) => k.svep);
export const useArGillad = (handle: string) => useKund((k) => k.svep.some((s) => s.ja && s.handle === handle));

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

/** null betyder att inget behöver ändras. Då skrivs och ritas heller inget. */
export const andraHyllsko = (id: string, andra: (s: Hyllsko) => Partial<Hyllsko> | null) =>
  kundforrad.skriv((k) => {
    const sko = k.hylla.find((s) => s.id === id);
    const nytt = sko && andra(sko);
    return nytt ? { ...k, hylla: k.hylla.map((s) => (s === sko ? { ...s, ...nytt } : s)) } : k;
  });
/** Skorna har kommit hem. Öppet köp och skötseln räknas från den dagen, inte från köpet. */
export const framme = (dag = idag()): Partial<Hyllsko> => ({ paVag: false, kom: dag, tillagd: dag });
export const taBortHyllsko = (id: string) => kundforrad.skriv((k) => ({ ...k, hylla: k.hylla.filter((s) => s.id !== id) }));

/** Ett par om dagen: trycker man två gånger räknas det ändå som en. */
export const taPa = (id: string, dag = idag()) => andraHyllsko(id, (s) => (s.burna.includes(dag) ? null : { burna: [...s.burna, dag].sort() }));
export const angraTaPa = (id: string, dag = idag()) => andraHyllsko(id, (s) => (s.burna.includes(dag) ? { burna: s.burna.filter((d) => d !== dag) } : null));

/** Senaste svaret gäller och hamnar sist. null tar bort svaret, så att kortet kommer tillbaka i högen. */
export const svaraSvep = (handle: string, ja: boolean | null) =>
  kundforrad.skriv((k) => ({ ...k, svep: [...k.svep.filter((s) => s.handle !== handle), ...(ja === null ? [] : [{ handle, ja }])] }));
export const gilla = (handle: string, ja: boolean) => svaraSvep(handle, ja || null);
/** Senast gillad först. */
export const useGillade = (): string[] => useSvep().filter((s) => s.ja).map((s) => s.handle).reverse();
