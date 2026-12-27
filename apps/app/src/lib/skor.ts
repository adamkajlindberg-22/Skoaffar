import { exempelskor, type Sko } from "@kardua/shopify";
import { skapaForrad, useForrad } from "./forrad";
import { adress, hamta } from "./server";
import { sprak } from "./texter";

/* Senast hämtade skor sparas, så att butiken går att bläddra i även på tunnelbanan. */
const skoforrad = skapaForrad<{ skor: Sko[] }>("skor.v1", { skor: [] });
const valda = (skor: Sko[]) => (adress && skor.length ? skor : exempelskor);

export const useSkor = (): Sko[] => valda(useForrad(skoforrad).skor);
export const allaSkor = (): Sko[] => valda(skoforrad.las().skor);
export const finnSko = (handle: string | null | undefined): Sko | null => allaSkor().find((s) => s.handle === handle) ?? null;

/** Hämtar butikens skor. Misslyckas det ligger de gamla kvar. */
export async function uppdateraSkor(): Promise<void> {
  if (!adress) return;
  try {
    const { skor } = await hamta<{ skor: Sko[] }>(`/api/skor?sprak=${sprak}`);
    if (Array.isArray(skor) && skor.length) skoforrad.skriv({ skor });
  } catch {}
}
