import type { Hyllsko, Kund, Person } from "./kund";

/** Skon så som den var vid senaste sparningen. Fotot är för stort för att sparas två gånger. */
type Skominne = Omit<Partial<Hyllsko>, "bild" | "vitt">;
/** Det som fanns på båda sidor vid senaste sparningen. Då går det att se om något är borttaget, nytt eller ändrat, och på vilken sida. */
export interface Bas { personer: string[]; hylla: string[]; svep: string[]; /** Saknas hos den som sparade senast före det här fanns. */ skor?: Record<string, Skominne>; gillade?: string[]; stad?: string | null }
export const basAv = (k: Kund): Bas => ({
  personer: k.personer.map((p) => p.id), hylla: k.hylla.map((s) => s.id), svep: k.svep.map((s) => s.handle),
  skor: Object.fromEntries(k.hylla.map(({ bild: _b, vitt: _v, ...s }) => [s.id, s])), gillade: k.svep.filter((s) => s.ja).map((s) => s.handle), stad: k.stad,
});
export const tomBas: Bas = { personer: [], hylla: [], svep: [] };

/** Tar med det som finns på båda sidor, och det som är nytt på en av dem. Det som är borttaget på en sida försvinner. */
function forena<T>(har: readonly T[], dar: readonly T[], bas: readonly string[], id: (x: T) => string, bada: (a: T, b: T) => T): T[] {
  const fanns = new Set(bas);
  const darMed = new Map(dar.map((x) => [id(x), x]));
  const harMed = new Set(har.map(id));
  return [
    ...har.flatMap((x) => { const y = darMed.get(id(x)); return y ? [bada(x, y)] : fanns.has(id(x)) ? [] : [x]; }),
    ...dar.filter((y) => !harMed.has(id(y)) && !fanns.has(id(y))),
  ];
}

const senast = (a: string | null, b: string | null) => (!a ? b : !b ? a : a > b ? a : b);
const lika = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const dagar = (a: string[], b: string[], bas: string[]) => [...new Set(forena(a, b, bas, (d) => d, (d) => d))].sort();

/** Vi vet inte vad som var ändrat sist, så inget får tappas. */
const allt = (a: Hyllsko, b: Hyllsko): Hyllsko => ({
  ...b, ...a,
  burna: dagar(a.burna, b.burna, []),
  forut: Math.max(a.forut, b.forut),
  vardad: senast(a.vardad, b.vardad),
  /* Skon är framme så fort någon av enheterna vet det. */
  paVag: a.paVag && b.paVag,
  kom: a.kom ?? b.kom,
  inre: a.inre ?? b.inre,
  svar: a.svar ?? b.svar,
  bild: a.bild ?? b.bild,
});
/** Det som har ändrats här sedan sist gäller. Resten tas från kontot, som kan ha fått det från en annan enhet. Så går det att ångra, och en gammal uppgift skriver inte över en ny. */
const sko = (a: Hyllsko, b: Hyllsko, bas: Skominne | undefined): Hyllsko => {
  if (!bas) return allt(a, b);
  const oandrat = (Object.keys(b) as (keyof Hyllsko)[]).filter((k) => k !== "bild" && k !== "vitt" && lika(a[k], bas[k as keyof Skominne]));
  return { ...b, ...a, ...Object.fromEntries(oandrat.map((k) => [k, b[k]])), bild: a.bild ?? b.bild, burna: dagar(a.burna, b.burna, bas.burna ?? []) };
};
const person = (a: Person, b: Person): Person => (a.uppdaterad >= b.uppdaterad ? a : b);

/** Slår ihop det som finns i webbläsaren med det som finns i kontot, utan att tappa något. */
export function slaIhop(har: Kund, dar: Kund, bas: Bas = tomBas): Kund {
  const personer = forena(har.personer, dar.personer, bas.personer, (p) => p.id, person);
  const aktiv = [har.aktiv, dar.aktiv].find((id) => id && personer.some((p) => p.id === id)) ?? personer[0]?.id ?? null;
  const gillade = bas.gillade && new Set(bas.gillade);
  return {
    personer, aktiv,
    hylla: forena(har.hylla, dar.hylla, bas.hylla, (s) => s.id, (a, b) => sko(a, b, bas.skor?.[a.id])),
    svep: forena(har.svep, dar.svep, bas.svep, (s) => s.handle, (a, b) => (gillade && a.ja === gillade.has(a.handle) ? b : a)),
    stad: bas.stad === undefined ? (har.stad ?? dar.stad) : har.stad === bas.stad ? dar.stad : har.stad,
  };
}
