import { antalGanger, kostnadPerGang, type Hyllpar } from "./hylla";

export interface Skoar<T> {
  /** Dagar det senaste året som något par på hyllan har varit ute. */
  dagar: number;
  /** Alla gånger, även de från före hyllan. */
  ganger: number;
  mest: { sko: T; ganger: number } | null;
  /** Paret som kostar minst per gång. */
  varde: { sko: T; perGang: number } | null;
  /** Dagen man helst skriver upp, 0 är söndag, och paret som oftast är med då. */
  veckodag: { dag: number; sko: T } | null;
  /** Paret som har stått stilla längst. */
  glomd: { sko: T; dagar: number } | null;
}

const DYGN = 864e5;
const tid = (d: string) => Date.parse(`${d}T12:00:00Z`);
const veckodag = (d: string) => new Date(tid(d)).getUTCDay();
const flest = <K>(l: readonly K[]): [K, number][] => [...l.reduce((m, k) => m.set(k, (m.get(k) ?? 0) + 1), new Map<K, number>())].sort((a, b) => b[1] - a[1]);

/** Året med skorna på hyllan. Bara sådant som går att läsa ur dagarna man har skrivit upp, och null där det är för lite att gå på. */
export function skoar<T extends Hyllpar>(hylla: readonly T[], idag: string): Skoar<T> {
  const skor = hylla.filter((s) => !s.paVag);
  const iAr = (d: string) => tid(d) > tid(idag) - 365 * DYGN && d <= idag;
  const dagarna = [...new Set(skor.flatMap((s) => s.burna.filter(iAr)))];
  const anvanda = skor.map((sko) => ({ sko, ganger: antalGanger(sko) })).filter((x) => x.ganger > 0).sort((a, b) => b.ganger - a.ganger);
  /* Efter ett par gånger säger priset per gång ingenting än. */
  const varde = anvanda.flatMap(({ sko, ganger }) => { const perGang = kostnadPerGang(sko); return ganger >= 5 && perGang !== null ? [{ sko, perGang }] : []; }).sort((a, b) => a.perGang - b.perGang);
  const veckans = flest(dagarna.map(veckodag));
  const tydlig = dagarna.length >= 8 && veckans[0]![1] >= 3 && veckans[0]![1] > (veckans[1]?.[1] ?? 0) ? veckans[0]![0] : null;
  const dagens = tydlig === null ? [] : skor.map((sko) => ({ sko, n: sko.burna.filter((d) => iAr(d) && veckodag(d) === tydlig).length })).sort((a, b) => b.n - a.n);
  const stilla = skor.length < 2 ? [] : skor.map((sko) => ({ sko, dagar: Math.round((tid(idag) - tid(sko.burna.reduce((a, b) => (b > a ? b : a), sko.tillagd))) / DYGN) })).filter((x) => x.dagar >= 30 && x.sko !== anvanda[0]?.sko).sort((a, b) => b.dagar - a.dagar);
  return {
    dagar: dagarna.length,
    ganger: anvanda.reduce((n, x) => n + x.ganger, 0),
    mest: anvanda[0] ?? null,
    varde: varde[0] ?? null,
    veckodag: tydlig === null ? null : { dag: tydlig, sko: dagens[0]!.sko },
    glomd: stilla[0] ?? null,
  };
}
