import { antalGanger, type Hyllpar } from "./hylla";
import { raknadLangd, type Passvar, type Skostorlek } from "./grund";

/** En sko kunden redan har. Formen är vad appen eller sajten kallar den, bara den är densamma för lika skor. */
export interface EgenSko extends Hyllpar { handle: string | null; namn: string; eu: number | null; inre?: number | null; svar?: Passvar | null; form?: string | null }
export interface Egenjamforelse { namn: string; eu: number; svar: Passvar; /** Så mycket längre den nya är inuti. */ mm: number; /** Den egna skon är inte uppmätt, bara räknad från storleken. */ raknad: boolean }

/** Skon mot en som kunden redan har och har sagt hur den sitter. Helst en som sitter perfekt, helst samma sort, helst den som används mest. */
export function motEgen(hylla: readonly EgenSko[], sko: { handle: string; form: string }, matt: Skostorlek | null): Egenjamforelse | null {
  if (!matt) return null;
  const vikt = (s: EgenSko) => Number(s.svar === "perfekt") * 1e6 + Number(s.form === sko.form) * 1e5 + Math.min(antalGanger(s), 9999);
  const egen = hylla.filter((s) => s.eu !== null && s.svar && !s.paVag && !(s.handle === sko.handle && s.eu === matt.eu)).sort((a, b) => vikt(b) - vikt(a))[0];
  if (!egen) return null;
  return { namn: egen.namn, eu: egen.eu!, svar: egen.svar!, mm: Math.round(matt.inreLangd - (egen.inre ?? raknadLangd(egen.eu!))) + 0, raknad: egen.inre == null };
}
