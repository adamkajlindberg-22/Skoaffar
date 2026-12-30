import type { Pris, Sprak } from "@kardua/shopify";

export { kortnamn, leveransdag } from "@kardua/shopify";

export const bcp = (sprak: string) => (sprak === "sv" ? "sv-SE" : "en-SE");

export function visaPris({ belopp, valuta }: Pris, sprak: string): string {
  const hel = Number.isInteger(belopp);
  if (sprak === "sv" && valuta === "SEK") return `${belopp.toLocaleString("sv-SE", { minimumFractionDigits: hel ? 0 : 2 })} kr`;
  return new Intl.NumberFormat(bcp(sprak), { style: "currency", currency: valuta, minimumFractionDigits: hel ? 0 : 2, maximumFractionDigits: 2 }).format(belopp);
}

/** Ett tal med komma på svenska och punkt på engelska. */
export const skrivTal = (n: number, sprak: string) => n.toLocaleString(sprak === "sv" ? "sv-SE" : "en-GB", { maximumFractionDigits: 1 });
export const visaDag = (d: Date, sprak: string) => d.toLocaleDateString(bcp(sprak), { weekday: "long", day: "numeric", month: "long" });
export const klass = (...k: (string | false | null | undefined)[]) => k.filter(Boolean).join(" ");
export type { Sprak };

/** "Torrt, regn, slask": bara det första ordet får stor bokstav. */
export const rada = (ord: readonly string[]) => ord.map((o, i) => (i ? o.toLowerCase() : o)).join(", ");
