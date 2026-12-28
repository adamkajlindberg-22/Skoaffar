import type { Hyllpar, Vaderlage } from "./hylla";

export interface Resa {
  dagar: number;
  vader: readonly Vaderlage[];
  /** Var man ska gå: gata, kullersten, gras, sno eller inne. */
  underlag: readonly string[];
}

export interface Packning<T> {
  par: T[];
  /** Paret som följer med för att de andra ska hinna torka. */
  byte: string | null;
  saknas: { vader: Vaderlage[]; underlag: string[] };
}

/** Så många par får plats. */
export const MAX_PAR = 3;
/** Från så många dagar är det värt att ha ett par att byta med. */
export const BYT_FRAN = 3;

const klararVader = (s: Hyllpar, v: Vaderlage) => s.vader.includes(v) || (v === "varme" && s.vader.includes("torrt"));

/**
 * Så få par ur hyllan som möjligt för resan. Räknas bara på det som står om skorna. Saknas något säger vi det.
 * Vid lika många väljs de par som täcker mest, och sedan de som är minst slitna.
 */
export function packa<T extends Hyllpar & { underlag: readonly string[] }>(hylla: readonly T[], resa: Resa): Packning<T> {
  const krav = [
    ...resa.vader.map((v) => ({ slag: "vader" as const, v, klarar: (s: T) => klararVader(s, v) })),
    ...resa.underlag.map((u) => ({ slag: "underlag" as const, v: u, klarar: (s: T) => s.underlag.includes(u) })),
  ];
  const skor = hylla.filter((s) => !s.paVag);
  const antal = (s: T) => krav.filter((k) => k.klarar(s)).length;
  const slitage = (s: T) => s.burna.length + (s.forut ?? 0);

  let basta: { val: T[]; tackt: number; summa: number; slit: number } | null = null;
  const prova = (val: T[], fran: number) => {
    if (val.length) {
      const tackt = krav.filter((k) => val.some((s) => k.klarar(s))).length;
      const summa = val.reduce((n, s) => n + antal(s), 0);
      const slit = val.reduce((n, s) => n + slitage(s), 0);
      const battre = !basta || tackt > basta.tackt || (tackt === basta.tackt && (val.length < basta.val.length || (val.length === basta.val.length && (summa > basta.summa || (summa === basta.summa && slit < basta.slit)))));
      if (tackt > 0 && battre) basta = { val: [...val], tackt, summa, slit };
    }
    if (val.length === MAX_PAR) return;
    for (let i = fran; i < skor.length; i++) prova([...val, skor[i]!], i + 1);
  };
  prova([], 0);

  const par: T[] = basta ? (basta as { val: T[] }).val : [];
  let byte: T | null = null;
  if (resa.dagar >= BYT_FRAN && par.length === 1) {
    const kvar = skor.filter((s) => !par.includes(s) && antal(s) > 0 && resa.vader.some((v) => klararVader(s, v)) && (!resa.underlag.length || resa.underlag.some((u) => s.underlag.includes(u))));
    byte = kvar.sort((a, b) => antal(b) - antal(a) || slitage(a) - slitage(b))[0] ?? null;
  }
  const saknas = krav.filter((k) => !par.some((s) => k.klarar(s)));
  return {
    par: byte ? [...par, byte] : par,
    byte: byte?.id ?? null,
    saknas: { vader: saknas.filter((k) => k.slag === "vader").map((k) => k.v as Vaderlage), underlag: saknas.filter((k) => k.slag === "underlag").map((k) => k.v) },
  };
}
