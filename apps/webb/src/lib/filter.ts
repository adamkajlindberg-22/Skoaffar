import type { Fotpar } from "@kardua/passform";
import { blanda, sokLista, type Sko } from "@kardua/shopify";
import { harMatt, sitter } from "./passa";

export const listfalt = ["kategori", "underlag", "vader", "material", "farg", "last"] as const;
export type Listfalt = (typeof listfalt)[number];
export const sorteringar = ["valda", "pris", "prisner", "snabbast"] as const;
export type Sortering = (typeof sorteringar)[number];

export interface Filter {
  q: string;
  sitter: boolean | null;
  /** Bara skor kunden har gillat. */
  gillade: boolean;
  /** Några utvalda skor, ur Svep eller en länk någon har skickat. */
  urval: string[];
  listor: Record<Listfalt, string[]>;
  storlek: number | null;
  maxPris: number | null;
  maxKlack: number | null;
  maxDagar: number | null;
  sort: Sortering;
}

const tal = (v: string | null): number | null => { const n = Number(v); return v && Number.isFinite(n) && n > 0 ? n : null; };

/** Filtren bor i adressen, så att en sökning går att dela och bakåtknappen fungerar. */
export function lasFilter(p: URLSearchParams): Filter {
  const sort = p.get("sort") as Sortering;
  return {
    q: (p.get("q") ?? "").slice(0, 300),
    sitter: p.has("sitter") ? p.get("sitter") === "1" : null,
    gillade: p.get("gillade") === "1",
    urval: (p.get("urval") ?? "").split(",").filter(Boolean).slice(0, 24),
    listor: Object.fromEntries(listfalt.map((f) => [f, (p.get(f) ?? "").split(",").filter(Boolean).slice(0, 12)])) as Filter["listor"],
    storlek: tal(p.get("storlek")), maxPris: tal(p.get("pris")), maxKlack: tal(p.get("klack")), maxDagar: tal(p.get("dagar")),
    sort: sorteringar.includes(sort) ? sort : "valda",
  };
}

export function skrivFilter(f: Filter): string {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.sitter !== null) p.set("sitter", f.sitter ? "1" : "0");
  if (f.gillade) p.set("gillade", "1");
  if (f.urval.length) p.set("urval", f.urval.join(","));
  for (const l of listfalt) if (f.listor[l].length) p.set(l, f.listor[l].join(","));
  if (f.storlek) p.set("storlek", String(f.storlek));
  if (f.maxPris) p.set("pris", String(f.maxPris));
  if (f.maxKlack) p.set("klack", String(f.maxKlack));
  if (f.maxDagar) p.set("dagar", String(f.maxDagar));
  if (f.sort !== "valda") p.set("sort", f.sort);
  return p.toString();
}

export const antalFilter = (f: Filter) => listfalt.reduce((n, l) => n + f.listor[l].length, 0) + [f.storlek, f.maxPris, f.maxKlack, f.maxDagar].filter(Boolean).length;

/** Saknar skon uppgiften räknas den inte in i något val. */
const finns = (v: string | null) => (v ? [v] : []);
const varden: Record<Listfalt, (s: Sko) => string[]> = {
  kategori: (s) => [s.kategori], underlag: (s) => s.underlag, vader: (s) => s.vader, material: (s) => finns(s.material.ovandel), farg: (s) => finns(s.farg), last: (s) => finns(s.last),
};

export interface Urval { skor: Sko[]; dolda: number; utanMatt: number }

/** par är null när kunden inte har mätt sig. Då finns inget "Sitter på mig" att slå på. */
export function filtrera(alla: readonly Sko[], f: Filter, par: Fotpar | null, gillade: readonly string[] = []): Urval {
  const bas = f.q ? sokLista(alla, f.q) : [...alla];
  const kvar = bas.filter((s) =>
    (!f.gillade || gillade.includes(s.handle)) &&
    (!f.urval.length || f.urval.includes(s.handle)) &&
    listfalt.every((l) => !f.listor[l].length || varden[l](s).some((v) => f.listor[l].includes(v))) &&
    (!f.storlek || s.storlekar.some((x) => x.eu === f.storlek && x.iLager)) &&
    (!f.maxPris || s.pris.belopp <= f.maxPris) &&
    (!f.maxKlack || (s.klackMm !== null && s.klackMm <= f.maxKlack)) &&
    (!f.maxDagar || (s.leveransdagar !== null && s.leveransdagar[1] <= f.maxDagar)),
  );
  const visa = par && f.sitter !== false ? kvar.filter((s) => sitter(s, par)) : kvar;
  if (f.sort === "pris") visa.sort((a, b) => a.pris.belopp - b.pris.belopp);
  if (f.sort === "prisner") visa.sort((a, b) => b.pris.belopp - a.pris.belopp);
  if (f.sort === "snabbast") visa.sort((a, b) => (a.leveransdagar?.[1] ?? 999) - (b.leveransdagar?.[1] ?? 999));
  /* Saknas måttet vet vi inte om skon sitter. Den räknas för sig, så att samma sko aldrig räknas två gånger. */
  const utanMatt = par && f.sitter !== false ? kvar.filter((s) => !harMatt(s)).length : 0;
  return { skor: visa, dolda: kvar.length - visa.length - utanMatt, utanMatt };
}

const iLager = (s: Sko) => s.storlekar.some((x) => x.iLager);
/** Butikens egen ordning: sorterna blandade, så att de första visar bredden, och slutsålda skor sist. */
export const iOrdning = (skor: readonly Sko[]): Sko[] => [...blanda(skor.filter(iLager)), ...skor.filter((s) => !iLager(s))];

const jamna = { pris: [200, 300, 500, 700, 1000, 1200, 1500, 2000, 2500, 3000, 4000, 5000, 7500, 10000], klack: [10, 30, 40, 60, 80], dagar: [3, 5, 7, 10, 14, 21] } as const;
/** Jämna gränser att välja på, högst fem. Var och en tar bort några skor och har några kvar, så att inget val är meningslöst. */
export function steg(varden: readonly (number | null | undefined)[], sort: keyof typeof jamna): number[] {
  const kanda = varden.filter((v): v is number => typeof v === "number");
  const under = (g: number) => kanda.filter((v) => v <= g).length;
  const bra = jamna[sort].filter((g, i, alla) => under(g) > 0 && under(g) < kanda.length && under(g) > (i ? under(alla[i - 1]!) : 0));
  if (bra.length <= 5) return bra;
  const valda = [0.12, 0.3, 0.5, 0.7, 0.88].map((del) => bra.reduce((a, b) => (Math.abs(under(b) / kanda.length - del) < Math.abs(under(a) / kanda.length - del) ? b : a)));
  return [...new Set(valda)];
}

/** De val som finns i sortimentet, så att inget filter leder till en tom sida. */
export const valFor = (alla: readonly Sko[], l: Listfalt) => [...new Set(alla.flatMap(varden[l]))];
