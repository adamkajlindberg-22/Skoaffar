import { exempelskor, exempelvard, type Korg, type Korgrad } from "@kardua/shopify";

/** Exempelbutikens korg, så att allt går att prova utan Shopify. Den går aldrig att betala. */
export type Exempelrad = [variantId: string, antal: number];

export function exempelkorg(rader: Exempelrad[]): Korg {
  const klara: Korgrad[] = rader.flatMap(([variantId, antal]): Korgrad[] => {
    const sko = exempelskor.find((s) => s.storlekar.some((x) => x.variantId === variantId));
    if (sko) return [{ id: variantId, variantId, handle: sko.handle, namn: sko.namn, detalj: sko.rubrik, eu: sko.storlekar.find((x) => x.variantId === variantId)!.eu, antal, pris: sko.pris, kategori: sko.kategori, bild: sko.bilder.kort, leveransdagar: sko.leveransdagar, leverantor: sko.leverantor }];
    const vard = exempelvard.find((v) => v.variantId === variantId);
    if (vard) return [{ id: variantId, variantId, handle: vard.handle, namn: vard.namn.sv, detalj: vard.varfor, eu: null, antal, pris: vard.pris, bild: null, leveransdagar: [6, 10] as const, leverantor: "a" }];
    return [];
  });
  return { id: "exempel", rader: klara, summa: { belopp: klara.reduce((s, r) => s + r.pris.belopp * r.antal, 0), valuta: "SEK" }, kassa: null, exempel: true };
}

/** Lägger till en vara. Ger null när varan inte finns. */
export function laggExempel(rader: Exempelrad[], variantId: string, antal = 1): Korg | null {
  const finns = rader.some((r) => r[0] === variantId);
  const korg = exempelkorg(finns ? rader.map(([v, n]): Exempelrad => [v, v === variantId ? Math.min(10, n + antal) : n]) : [...rader, [variantId, antal]]);
  return korg.rader.some((r) => r.variantId === variantId) ? korg : null;
}

/** Byter antal eller storlek. Noll tar bort raden. */
export const andraExempel = (rader: Exempelrad[], radId: string, antal: number, variantId?: string): Korg =>
  exempelkorg(rader.flatMap((r): Exempelrad[] => (r[0] !== radId ? [r] : antal ? [[variantId ?? r[0], antal]] : [])));

export const raderAv = (korg: Korg): Exempelrad[] => korg.rader.map((r) => [r.variantId, r.antal]);
