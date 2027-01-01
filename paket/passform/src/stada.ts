import { matfel, utrymme, type Fot, type Fotpar, type Passvar } from "./grund";

/**
 * Det som ligger sparat hos kunden kan vara skrivet av en äldre version, eller vara trasigt. Här lagas det när det läses, fält för fält,
 * så att en enda dålig uppgift aldrig kan fälla en sida. Det som är rätt rörs inte.
 */
type Okant = Record<string, unknown>;
const objekt = (v: unknown): Okant | null => (v && typeof v === "object" && !Array.isArray(v) ? (v as Okant) : null);
const text = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v : null);
const tal = (v: unknown, min: number, max: number): number | null => (typeof v === "number" && v >= min && v <= max ? v : null);
const datum = (v: unknown): string | null => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) ? v : null);
const ord = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
/** Formerna en friställd sko kan ha. En okänd form, från en nyare version på en annan enhet, går inte att ställa på hyllan. Då visas bilden som ett vanligt foto. */
export const friformer = ["lag", "hog", "ballerina", "hel", "skaft"] as const;
const svaren: readonly Passvar[] = ["for_liten", "lite_liten", "perfekt", "lite_stor", "for_stor"];

export function stadaPar(v: unknown): Fotpar | null {
  const par = objekt(v);
  if (!par) return null;
  const metod = par.metod === "sko" || par.metod === "foto" ? par.metod : "linjal";
  const fot = (f: unknown): Fot | null => {
    const o = objekt(f), langd = tal(o?.langd, 100, 360);
    if (!o || langd === null) return null;
    const { bredd: _, ...resten } = o, bredd = tal(o.bredd, 40, 160);
    return { ...resten, langd, fel: tal(o.fel, 0, 20) ?? matfel[metod], ...(bredd !== null && { bredd }) };
  };
  const vanster = fot(par.vanster), hoger = fot(par.hoger);
  return vanster && hoger ? { ...par, vanster, hoger, metod } : null;
}

/** Var skon står i en produktbild. Fattas ett tal går bilden inte att ställa, och då visas den som ett vanligt foto. */
const vitbild = (v: unknown) => { const o = objekt(v); return o && ["x", "y", "b", "h", "form", "ljus"].every((k) => tal(o[k], 0, 20) !== null) && (o.b as number) > 0 && (o.h as number) > 0 && (o.form as number) > 0 ? o : null; };

/** Ett fotpass utan läsbara mått går inte att rädda. Då får kunden mäta om, i stället för att få fel storlek. */
export function stadaPerson<T extends object>(v: unknown, start: T): (T & { id: string; par: Fotpar; uppdaterad: string }) | null {
  const o = objekt(v), par = stadaPar(o?.par), id = text(o?.id);
  if (!o || !par || !id) return null;
  return { ...start, ...o, id, par, uppdaterad: typeof o.uppdaterad === "string" && !Number.isNaN(Date.parse(o.uppdaterad)) ? o.uppdaterad : new Date(0).toISOString() };
}

/** start är sajtens eller appens egna fält, med det värde de ska ha när de saknas. */
export function stadaHyllsko<T extends object>(v: unknown, start: T): T | null {
  const o = objekt(v), id = text(o?.id), namn = text(o?.namn) ?? text(o?.handle);
  if (!o || !id || !namn) return null;
  const s: Okant = { ...start, ...o };
  const hel: Okant = {
    ...s, id, namn, handle: text(s.handle), eu: tal(s.eu, 15, 55), pris: tal(s.pris, 0, 99_999), material: text(s.material) ?? "annat", vader: ord(s.vader),
    burna: ord(s.burna).filter(datum), vardad: datum(s.vardad), paVag: s.paVag === true, tillagd: datum(s.tillagd) ?? "2026-01-01",
  };
  if ("inre" in s) hel.inre = tal(s.inre, 80, 420);
  if ("underlag" in s) hel.underlag = ord(s.underlag);
  if ("forut" in s) hel.forut = Math.round(tal(s.forut, 0, 5000) ?? 0);
  if ("kom" in s) hel.kom = datum(s.kom);
  if ("svar" in s) hel.svar = svaren.includes(s.svar as Passvar) ? s.svar : null;
  if ("typ" in s) hel.typ = typeof s.typ === "string" && s.typ in utrymme ? s.typ : null;
  if ("vitt" in s) hel.vitt = vitbild(s.vitt);
  for (const bild of ["bild", "foto", "farg"]) if (bild in s) hel[bild] = text(s[bild]);
  if ("form" in s) hel.form = friformer.find((f) => f === s.form) ?? null;
  return hel as T;
}

export const stadaSvep = (v: unknown): { handle: string; ja: boolean }[] =>
  (Array.isArray(v) ? v : []).flatMap((x) => { const o = objekt(x), handle = text(o?.handle); return o && handle ? [{ handle, ja: o.ja === true }] : []; });

/** Går varje del av listan att läsa behålls resten, i samma ordning. */
export const stadaLista = <T>(v: unknown, stada: (x: unknown) => T | null): T[] => (Array.isArray(v) ? v : []).flatMap((x) => stada(x) ?? []);
