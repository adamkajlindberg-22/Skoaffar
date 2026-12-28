import { bastaStorlek, bedom, bedomBredd, bredasteFoten, inreMatt, langstaFoten, utrymme, type BastaStorlek, type Fotpar, type Granser, type Passning, type Skostorlek, type Skotyp } from "./grund";

/** Längden och bredden tillsammans. */
export type Heldom = Passning | "smal";

/** Är skon smalare än foten sitter den inte, hur rätt längden än är. Är längden fel säger vi det först. */
export function bedomPar(par: Fotpar, sko: Skostorlek, typ: Skotyp, g: Granser = utrymme[typ]): Heldom {
  const langd = bedom(langstaFoten(par).fot, sko, typ, g);
  return langd === "sitter" && bedomBredd(bredasteFoten(par), sko, typ) === "smal" ? "smal" : langd;
}

interface Lagerstorlek { eu: number; matt: Skostorlek | null; iLager: boolean }
export interface Storleksval extends Omit<BastaStorlek, "passning"> { passning: Heldom }

/** Bästa storleken av en sko. Räknar bara med uppmätta storlekar i lager, om inget annat sägs. */
export function valjStorlek(storlekar: readonly Lagerstorlek[], par: Fotpar, typ: Skotyp, g: Granser = utrymme[typ], { raknade = false, slut = false } = {}): Storleksval | null {
  const alla = storlekar.filter((s) => raknade || s.matt).sort((a, b) => a.eu - b.eu);
  const val = bastaStorlek(par, alla.filter((s) => slut || s.iLager).map((s) => s.matt ?? inreMatt(s.eu)), typ, g);
  if (!val) return null;
  /* Den andra storleken måste ligga alldeles intill. Är den emellan slut är två steg för långt. */
  const plats = (eu: number) => alla.findIndex((s) => s.eu === eu);
  const alternativ = val.alternativ && Math.abs(plats(val.alternativ.eu) - plats(val.storlek.eu)) === 1 ? val.alternativ : null;
  return { ...val, alternativ, passning: bedomPar(par, val.storlek, typ, g) };
}

/** Storleken som hade suttit, men är slut. null när en i lager också sitter. */
export function slutsald(storlekar: readonly Lagerstorlek[], par: Fotpar, typ: Skotyp, g: Granser = utrymme[typ]): Skostorlek | null {
  if (valjStorlek(storlekar, par, typ, g)?.passning === "sitter") return null;
  const basta = valjStorlek(storlekar, par, typ, g, { slut: true });
  return basta?.passning === "sitter" ? basta.storlek : null;
}
