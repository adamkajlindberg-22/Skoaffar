import { prislage, type Pris, type Sko } from "@kardua/shopify";
import { sprak, t } from "./texter";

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

/** Skons pris i text, det som stryks, och hur de läses upp. Samma regler som på sajten, se prislage. */
export function skopris(sko: Pick<Sko, "pris" | "lagstaPris30" | "storlekar">, eu?: number | null): { nu: string; fore: string | null; upplast: string } {
  const p = prislage(sko, eu);
  const nu = p.fran ? t("pris.fran", { pris: visaPris(p.nu) }) : visaPris(p.nu);
  const fore = p.fore && visaPris(p.fore);
  return { nu, fore, upplast: fore ? `${t("pris.forut")} ${fore}. ${t("pris.nu")} ${nu}` : nu };
}

export { kortnamn, leveransdag } from "@kardua/shopify";

export const visaDag = (d: Date) => d.toLocaleDateString(bcp, { weekday: "long", day: "numeric", month: "long" });
export const visaVeckodag = (d: Date) => d.toLocaleDateString(bcp, { weekday: "long" });
/** "mån", till de små dagarna på hyllan. */
export const visaDagnamn = (d: Date) => d.toLocaleDateString(bcp, { weekday: "short" }).replace(".", "");
export const visaKortDag = (d: Date) => d.toLocaleDateString(bcp, { day: "numeric", month: "long" });

export { tolkaGanger, tolkaPris, tolkaStorlek } from "@kardua/shopify";
