import type { Hyllsko, Kund, Person } from "./kund";

/** Det som fanns på båda sidor vid senaste sparningen. Då går det att se om något är borttaget eller nytt. */
export interface Bas { personer: string[]; hylla: string[]; svep: string[] }
export const basAv = (k: Kund): Bas => ({ personer: k.personer.map((p) => p.id), hylla: k.hylla.map((s) => s.id), svep: k.svep.map((s) => s.handle) });
export const tomBas: Bas = { personer: [], hylla: [], svep: [] };

/** Tar med det som finns på båda sidor, och det som är nytt på en av dem. Det som är borttaget på en sida försvinner. */
function forena<T>(har: T[], dar: T[], bas: string[], id: (x: T) => string, bada: (a: T, b: T) => T): T[] {
  const fanns = new Set(bas);
  const darMed = new Map(dar.map((x) => [id(x), x]));
  const harMed = new Set(har.map(id));
  return [
    ...har.flatMap((x) => { const y = darMed.get(id(x)); return y ? [bada(x, y)] : fanns.has(id(x)) ? [] : [x]; }),
    ...dar.filter((y) => !harMed.has(id(y)) && !fanns.has(id(y))),
  ];
}

const senast = (a: string | null, b: string | null) => (!a ? b : !b ? a : a > b ? a : b);
const sko = (a: Hyllsko, b: Hyllsko): Hyllsko => ({
  ...b, ...a,
  burna: [...new Set([...a.burna, ...b.burna])].sort(),
  forut: Math.max(a.forut, b.forut),
  vardad: senast(a.vardad, b.vardad),
  /* Skon är framme så fort någon av enheterna vet det. */
  paVag: a.paVag && b.paVag,
  kom: a.kom ?? b.kom,
  inre: a.inre ?? b.inre,
  svar: a.svar ?? b.svar,
  bild: a.bild ?? b.bild,
});
const person = (a: Person, b: Person): Person => (a.uppdaterad >= b.uppdaterad ? a : b);

/** Slår ihop det som finns i webbläsaren med det som finns i kontot, utan att tappa något. */
export function slaIhop(har: Kund, dar: Kund, bas: Bas = tomBas): Kund {
  const personer = forena(har.personer, dar.personer, bas.personer, (p) => p.id, person);
  const aktiv = [har.aktiv, dar.aktiv].find((id) => id && personer.some((p) => p.id === id)) ?? personer[0]?.id ?? null;
  return { personer, aktiv, hylla: forena(har.hylla, dar.hylla, bas.hylla, (s) => s.id, sko), svep: forena(har.svep, dar.svep, bas.svep, (s) => s.handle, (a) => a), stad: har.stad ?? dar.stad };
}
