import { blanda, iLager, type Kategori, type Sko } from "@kardua/shopify";

/** Så många skor man sveper innan vi vågar säga något om smaken. */
export const SVEP_ANTAL = 15;

export type Smakord = "laga" | "hoga" | "ljusa" | "morka" | "bruna" | "smala" | "breda" | "snorlosa";
export interface Smak { ord: Smakord[]; helst: Kategori | null }

const hoga: ReadonlySet<Sko["typ"]> = new Set<Sko["typ"]>(["kanga", "stovel"]);
const drag: [Smakord, (s: Sko) => boolean][] = [
  ["laga", (s) => !hoga.has(s.typ) && s.klackMm !== null && s.klackMm <= 30],
  ["hoga", (s) => hoga.has(s.typ) || (s.klackMm ?? 0) > 50],
  ["ljusa", (s) => ["vit", "gra", "beige"].includes(s.farg ?? "")],
  ["morka", (s) => ["svart", "marin", "vinrod", "gron"].includes(s.farg ?? "")],
  ["bruna", (s) => ["konjak", "brun"].includes(s.farg ?? "")],
  ["smala", (s) => s.last === "smal"],
  ["breda", (s) => s.last === "bred"],
  ["snorlosa", (s) => s.material.snoren === null],
];

/** Smaken i ord. Ett drag räknas bara om de flesta gillade har det, och oftare än bland dem man valde bort. */
export function smak(gillade: readonly Sko[], bort: readonly Sko[]): Smak {
  if (gillade.length < 2) return { ord: [], helst: null };
  const andel = (skor: readonly Sko[], f: (s: Sko) => boolean) => (skor.length ? skor.filter(f).length / skor.length : 0);
  const ord = drag
    .map(([o, f]) => ({ o, ja: andel(gillade, f), nej: andel(bort, f) }))
    .filter(({ ja, nej }) => ja >= 0.6 && ja > nej)
    .sort((a, b) => b.ja - b.nej - (a.ja - a.nej))
    .slice(0, 3)
    .map(({ o }) => o);
  const antal = new Map<Kategori, number>();
  for (const s of gillade) antal.set(s.kategori, (antal.get(s.kategori) ?? 0) + 1);
  const [mest] = [...antal].sort((a, b) => b[1] - a[1]);
  return { ord, helst: mest && mest[1] / gillade.length >= 0.6 ? mest[0] : null };
}

/**
 * Korten i en omgång, så olika som möjligt. Bara skor som går att köpa, och en färg av varje modell.
 * Skor man inte har svept på än går först, och bland dem de som sitter på kundens fötter.
 */
export function valjKort(skor: readonly Sko[], { svepta = [], sitter = () => true }: { svepta?: readonly string[]; sitter?: (s: Sko) => boolean } = {}, antal = SVEP_ANTAL): Sko[] {
  const modeller = new Set<string>();
  const alla = blanda(skor.filter(iLager)).filter((s) => {
    if (modeller.has(s.handle)) return false;
    for (const h of [s.handle, ...s.syskon]) modeller.add(h);
    return true;
  });
  const ny = (s: Sko) => ![s.handle, ...s.syskon].some((h) => svepta.includes(h));
  const plats = (s: Sko) => (ny(s) ? 0 : 2) + (sitter(s) ? 0 : 1);
  return blanda([0, 1, 2, 3].flatMap((p) => alla.filter((s) => plats(s) === p)).slice(0, antal));
}
