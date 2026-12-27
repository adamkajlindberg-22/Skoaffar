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
export const visaKortDag = (d: Date) => d.toLocaleDateString(bcp, { day: "numeric", month: "long" });
