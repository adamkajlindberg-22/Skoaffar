import { saknadLast, sok, tolkaSamtal, type Skal, type Sko } from "@kardua/shopify";

export interface Rad { ai: boolean; typ: "skor" | "vard" | "manniska"; svar: string | null; /** Lästen kunden bad om men som inget av förslagen har. */ brist?: "bred" | "smal" | null; skor: { handle: string; varfor: string | null; skal: Skal[] }[] }

/* Smärta och sår ska aldrig nå en modell som säljer skor. Orden fångas här, innan något skickas. */
const vardord = /(^|[^\p{L}])(ont|värk\p{L}*|smärt\p{L}*|sår\p{L}*|diabet\p{L}*|hälsporre|hallux|inflammation\p{L}*|domn\p{L}*|bruten|brutit|svull\p{L}*|pain\p{L}*|hurts?|hurting|ache|aching|sores?|ulcers?|wounds?|bunions?|numb\p{L}*|plantar|swollen)(?![\p{L}])/iu;
export const omHalsa = (text: string) => vardord.test(text);

export const iLager = (s: Sko) => s.storlekar.some((x) => x.iLager);

/** Rådet utan AI. Det räcker långt, för sökningen förstår underlag, väder, färg, klack och pris. */
export function enkeltRad(skor: readonly Sko[], texter: readonly string[]): Rad {
  const fraga = tolkaSamtal(texter);
  const traffar = sok(skor.filter(iLager), fraga).slice(0, 3);
  return { ai: false, typ: "skor", svar: null, brist: saknadLast(fraga, traffar.map((t) => t.sko)), skor: traffar.map((t) => ({ handle: t.sko.handle, varfor: null, skal: t.skal })) };
}
