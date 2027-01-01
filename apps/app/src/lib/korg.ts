import { franButik, type Korg, type Korgrad } from "@kardua/shopify";
import { useSyncExternalStore } from "react";
import { skapaForrad } from "./forrad";
import { laggPaHyllan } from "./kund";
import { adress, hamta, Serverfel } from "./server";
import { allaSkor, finnSko } from "./skor";
import { sprak } from "./texter";

/**
 * Varukorgen. Med server är den Shopifys, samma som på sajten. Utan server ligger den i telefonen
 * och kan bara innehålla exempelskor, som aldrig går att köpa.
 */
type Lokalrad = [variantId: string, antal: number];
const lokal = skapaForrad<{ rader: Lokalrad[] }>("korg.v1", { rader: [] });

export function byggExempelkorg(rader: readonly Lokalrad[], skor = allaSkor()): Korg {
  const klara = rader.flatMap(([variantId, antal]): Korgrad[] => {
    const sko = skor.find((s) => s.storlekar.some((x) => x.variantId === variantId));
    if (!sko) return [];
    return [{ id: variantId, variantId, handle: sko.handle, namn: sko.namn, detalj: sko.rubrik, eu: sko.storlekar.find((x) => x.variantId === variantId)!.eu, antal, pris: sko.pris, bild: sko.bilder.kort, ...(sko.bilder.vitt && { vitt: sko.bilder.vitt }), leveransdagar: sko.leveransdagar, leverantor: sko.leverantor }];
  });
  return { id: "exempel", rader: klara, summa: { belopp: klara.reduce((s, r) => s + r.pris.belopp * r.antal, 0), valuta: "SEK" }, kassa: null, exempel: true };
}

/** Samma fel och samma ord som på sajten, se korg.fel i texterna. */
export type Korgfel = "hamta" | "korg" | "slut" | "farre" | "kassa" | "slutrad";
interface Lage { korg: Korg | null; jobbar: boolean; fel: Korgfel | null }
let lage: Lage = { korg: null, jobbar: false, fel: null };
const lyssnare = new Set<() => void>();
const satt = (ny: Partial<Lage>) => {
  /* Korgen läses varje gång appen tas fram. Är den likadan som förut ska inget ritas om. */
  const korg = ny.korg && JSON.stringify(ny.korg) === JSON.stringify(lage.korg) ? lage.korg : ny.korg;
  const nytt = { ...lage, ...ny, ...(korg !== undefined && { korg }) };
  if (nytt.korg === lage.korg && nytt.jobbar === lage.jobbar && nytt.fel === lage.fel) return;
  lage = nytt;
  lyssnare.forEach((f) => f());
};
const lyssna = (f: () => void) => { lyssnare.add(f); return () => void lyssnare.delete(f); };

export const useKorg = () => useSyncExternalStore(lyssna, () => lage, () => lage);
export const antalVaror = (korg: Korg | null) => korg?.rader.reduce((s, r) => s + r.antal, 0) ?? 0;
/** För skärmar som bara visar hur många varor som ligger i korgen. */
export const useAntalVaror = () => useSyncExternalStore(lyssna, () => antalVaror(lage.korg), () => antalVaror(lage.korg));
export const useKorgenJobbar = () => useSyncExternalStore(lyssna, () => lage.jobbar, () => lage.jobbar);

/**
 * Korgen som är på väg att betalas. Kunden lämnar ofta appen för Swish eller BankID, och då kan telefonen stänga den.
 * Den ligger kvar här tills köpet är klart eller kunden ändrar i korgen.
 */
const VECKA = 7 * 86_400_000;
const betalas = skapaForrad<{ korg: Korg | null; nar: number }>("betalas.v1", { korg: null, nar: 0 }, (f) => ({ korg: Array.isArray(f.korg?.rader) ? f.korg : null, nar: Number(f.nar) || 0 }));
export const glomKopet = () => { if (betalas.las().korg) betalas.skriv({ korg: null, nar: 0 }); };

async function anropa(init?: RequestInit): Promise<boolean> {
  if (init) glomKopet();
  /* Att läsa en korg som redan visas ska inte låsa köpknappen. */
  satt({ jobbar: init !== undefined || !lage.korg, fel: null });
  try {
    const { korg } = await hamta<{ korg: Korg | null }>(`/api/korg?sprak=${sprak}`, init && { ...init, headers: { "Content-Type": "application/json" } });
    satt({ korg, jobbar: false, fel: korg?.varning ?? null });
    return korg?.varning !== "slut";
  } catch (e) {
    const fel = e instanceof Serverfel ? e.svar.fel : null;
    satt({ jobbar: false, fel: fel === "slut" || fel === "farre" ? fel : init === undefined ? "hamta" : "korg" });
    return false;
  }
}
const lokalt = (andra: (rader: Lokalrad[]) => Lokalrad[]) => {
  lokal.skriv((k) => ({ rader: andra(k.rader) }));
  satt({ korg: byggExempelkorg(lokal.las().rader) });
  return true;
};

/** Utan server ligger korgen i telefonen. Då syns den direkt, i stället för att dyka upp en stund efter starten. */
export const visaSparadKorg = () => { if (!adress) void hamtaKorg(); };
export const hamtaKorg = async (): Promise<boolean> => (adress ? anropa() : lokalt((r) => r));

export const laggIKorgen = async (variantId: string, antal = 1): Promise<boolean> =>
  adress ? anropa({ method: "POST", body: JSON.stringify({ variantId, antal }) }) : lokalt((r) => (r.some((x) => x[0] === variantId) ? r.map(([v, n]) => [v, v === variantId ? Math.min(10, n + antal) : n]) : [...r, [variantId, antal]]));

/** Byter antal eller storlek. Noll tar bort raden. */
export const andraRader = (rader: readonly Lokalrad[], radId: string, antal: number, variantId = radId): Lokalrad[] =>
  rader.flatMap(([v, n]): Lokalrad[] => (v !== radId ? [[v, n]] : antal > 0 ? [[variantId, Math.min(10, antal)]] : []));
export const andraAntal = async (radId: string, antal: number, variantId?: string): Promise<boolean> =>
  adress ? anropa({ method: "PATCH", body: JSON.stringify({ radId, antal, variantId }) }) : lokalt((r) => andraRader(r, radId, antal, variantId));

/** Kunden skickas bara till en säker kassa. Provas appen mot en butik på den egna datorn får kassan ligga där också. */
export const sakerKassa = (url: string, server = adress) => url.startsWith("https://") || (!!server?.startsWith("http://localhost:") && url.startsWith("http://localhost:"));

/** Kassan gick inte att visa. */
export const kassanStangd = () => satt({ fel: "kassa" });

/** Adressen till Shopifys kassa, på kundens språk. Hämtas först när kunden går dit, så att den är färsk och servern har kollat lagret. null när det inte går, och då står det varför. */
export async function hamtaKassan(): Promise<string | null> {
  satt({ jobbar: true, fel: null });
  try {
    const { kassa } = await hamta<{ kassa: string }>(`/api/kassa?sprak=${sprak}`, { method: "POST" });
    if (!sakerKassa(kassa)) throw new Error("Kassans adress är inte säker");
    betalas.skriv({ korg: lage.korg, nar: Date.now() });
    satt({ jobbar: false });
    return kassa;
  } catch (e) {
    const { fel, korg } = (e instanceof Serverfel ? e.svar : {}) as { fel?: string; korg?: Korg | null };
    satt({ jobbar: false, ...(korg !== undefined && { korg }), fel: fel === "slutrad" ? fel : fel === "tom" ? null : "kassa" });
    return null;
  }
}
/** Shopify glömmer en betald korg. Finns den inte längre när kunden kommer tillbaka från kassan är köpet klart. */
export const arBetald = async (): Promise<boolean> => (await hamtaKorg()) && lage.korg === null;

/** Efter köpet ställs skorna på hyllan med texten "På väg". Beskedet kan komma från flera håll, men skorna ställs dit en gång. */
export function kopKlart(): void {
  const { korg } = betalas.las();
  glomKopet();
  for (const r of korg?.rader ?? []) {
    if (r.eu === null) continue;
    const sko = finnSko(r.handle);
    laggPaHyllan({ ...(sko && franButik(sko, r.eu)), namn: r.namn.slice(0, 80), handle: r.handle, eu: r.eu, pris: r.pris.belopp, paVag: true });
  }
  satt({ korg: null, fel: null });
}

/** Stängdes appen innan kunden var tillbaka från kassan? Finns korgen inte längre hos Shopify blev köpet av. `hamtad` är svaret från hamtaKorg. */
export function hittaKopet(hamtad: boolean, nu = Date.now()): void {
  const { korg, nar } = betalas.las();
  if (hamtad && korg && lage.korg === null && nu - nar < VECKA) kopKlart();
}
