import type { Pris } from "@kardua/shopify";
import { sprak } from "./texter";

const bcp = sprak === "sv" ? "sv-SE" : "en-SE";

/* Tusentalen skrivs för hand. Telefonernas egna talformat skiljer sig åt mellan iOS och Android. */
const tusental = (n: number, tecken: string) => String(n).replace(/\B(?=(\d{3})+$)/g, tecken);

export function visaPris({ belopp, valuta }: Pris): string {
  const hel = Math.trunc(belopp);
  const ore = Math.round((belopp - hel) * 100);
  const [skilje, decimal] = sprak === "sv" ? ["\u00a0", ","] : [",", "."];
  const tal = tusental(hel, skilje) + (ore ? `${decimal}${String(ore).padStart(2, "0")}` : "");
  return sprak === "sv" && valuta === "SEK" ? `${tal}\u00a0kr` : `${valuta}\u00a0${tal}`;
}

/** Leveransdagen räknas i arbetsdagar från i dag. Beställning efter 14 går i väg nästa dag. */
export function leveransdag(dagar: number, nu = new Date()): Date {
  const d = new Date(nu);
  let kvar = dagar + (d.getHours() >= 14 ? 1 : 0);
  while (kvar > 0) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) kvar--;
  }
  return d;
}

export const visaDag = (d: Date) => d.toLocaleDateString(bcp, { weekday: "long", day: "numeric", month: "long" });
export const visaVeckodag = (d: Date) => d.toLocaleDateString(bcp, { weekday: "long" });
/** "mån", till de små dagarna på hyllan. */
export const visaDagnamn = (d: Date) => d.toLocaleDateString(bcp, { weekday: "short" }).replace(".", "");
export const visaKortDag = (d: Date) => d.toLocaleDateString(bcp, { day: "numeric", month: "long" });

const siffror = (text: string) => text.replace(/[\s\u00a0]|kr|sek/gi, "");
/** Ett pris i hela kronor. Tomt är ett svar, noll är det inte. */
export function tolkaPris(text: string): { ok: true; kronor: number | null } | { ok: false } {
  const s = siffror(text);
  if (!s) return { ok: true, kronor: null };
  return /^\d{1,6}$/.test(s) && Number(s) > 0 ? { ok: true, kronor: Number(s) } : { ok: false };
}
/** Ungefär hur många gånger en sko har burits. Tomt är noll. */
export function tolkaGanger(text: string): { ok: true; antal: number } | { ok: false } {
  const s = siffror(text);
  return /^\d{0,4}$/.test(s) ? { ok: true, antal: Number(s) } : { ok: false };
}
/** Storleken så som kunden skriver den: 42, 42,5 eller 42.5. Tomt är ett svar. */
export function tolkaStorlek(text: string): { ok: true; eu: number | null } | { ok: false } {
  const s = text.trim().replace(",", ".");
  if (!s) return { ok: true, eu: null };
  const eu = Math.round(Number(s) * 2) / 2;
  return eu >= 15 && eu <= 55 ? { ok: true, eu } : { ok: false };
}
