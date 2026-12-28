import { deBasta, finnArende, samtala, type Arende, type Brist, type Skal, type Sko } from "@kardua/shopify";

export interface Rad {
  ai: boolean;
  typ: "skor" | "vard" | "manniska" | "arende";
  svar: string | null;
  /** En praktisk fråga, som frakt eller retur. Kan stå ensam eller före skorna. */
  arende?: Arende | null;
  /** Det kunden bad om som vi inte har. */
  brist?: Brist | null;
  /** Sökningen förstod ingenting av frågan. */
  oklar?: boolean;
  skor: { handle: string; varfor: string | null; skal: Skal[] }[];
}

/* Smärta och sår ska aldrig nå en modell som säljer skor. Orden fångas här, innan något skickas. */
const vardord = /(^|[^\p{L}])(ont|värk\p{L}*|smärt\p{L}*|sår\p{L}*|diabet\p{L}*|hälsporre|hallux|inflammation\p{L}*|domn\p{L}*|bruten|brutit|svull\p{L}*|pain\p{L}*|hurts?|hurting|ache|aching|sores?|ulcers?|wounds?|bunions?|numb\p{L}*|plantar|swollen)(?![\p{L}])/iu;
export const omHalsa = (text: string) => vardord.test(text);

export const iLager = (s: Sko) => s.storlekar.some((x) => x.iLager);

/** Praktiska frågor har fasta svar. De går före sökningen och AI:n, så att svaret alltid säger samma sak som infosidorna. */
export function fastSvar(text: string): Rad | null {
  const a = finnArende(text);
  return a?.ensam ? { ai: false, typ: "arende", svar: null, arende: a.arende, skor: [] } : null;
}

/** Rådet utan AI. Det räcker långt, för sökningen förstår underlag, väder, färg, klack och pris. */
export function enkeltRad(skor: readonly Sko[], texter: readonly string[]): Rad {
  const sista = texter.at(-1) ?? "";
  const fast = fastSvar(sista);
  if (fast) return fast;
  const { traffar, brist, oklar } = samtala(skor.filter(iLager), texter);
  return { ai: false, typ: "skor", svar: null, arende: finnArende(sista)?.arende ?? null, brist, oklar, skor: deBasta(traffar).map((t) => ({ handle: t.sko.handle, varfor: null, skal: t.skal })) };
}
