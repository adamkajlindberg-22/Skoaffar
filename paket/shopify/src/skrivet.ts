import { lasStorlek } from "./varden";

/* Det kunden skriver själv på Skohyllan, i Laga och i appen. Tomt är ett svar. Går det inte att läsa säger fältet det, i stället för att uppgiften tyst försvinner. */
const bara = (text: string) => text.replace(/[\s\u00a0]|kr(onor)?\.?|sek|:?-$/gi, "");

/** Ett pris i hela kronor: 1299, "1 299 kr", "1.299", "1299:-" och "349,50". Ören avrundas, och noll är inget pris. */
export function tolkaPris(text: string): { ok: true; kronor: number | null } | { ok: false } {
  const s = bara(text.trim());
  if (!s) return { ok: true, kronor: null };
  const m = s.match(/^(\d{1,6}|\d{1,3}(?:[.,]\d{3})+)(?:[.,:](\d{1,2}))?$/);
  const kronor = m ? Math.round(Number(m[1]!.replace(/\D/g, "")) + Number(`0.${m[2] ?? 0}`)) : 0;
  return kronor > 0 && kronor < 100_000 ? { ok: true, kronor } : { ok: false };
}

/** Ungefär hur många gånger en sko har burits. Tomt är noll. */
export function tolkaGanger(text: string): { ok: true; antal: number } | { ok: false } {
  const s = bara(text);
  return /^\d{0,4}$/.test(s) && Number(s) <= 5000 ? { ok: true, antal: Number(s) } : { ok: false };
}

/** Storleken, läst på samma sätt som i butiken: 42, 42,5 och 42 2/3. */
export function tolkaStorlek(text: string): { ok: true; eu: number | null } | { ok: false } {
  if (!text.trim()) return { ok: true, eu: null };
  const eu = lasStorlek(text);
  return eu === null ? { ok: false } : { ok: true, eu };
}
