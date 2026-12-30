import type { Sko } from "./typer";

/** Skons uppmätta längd inuti i en viss storlek. */
export const innermatt = (sko: Pick<Sko, "storlekar">, eu: number | null) => sko.storlekar.find((s) => s.eu === eu)?.matt?.inreLangd ?? null;

/** En sko ur butiken, så som den ställs på hyllan. Allt som behövs senare följer med, för skon kan sluta säljas. */
export const franButik = (sko: Sko, eu: number | null = null) => ({
  eu, inre: innermatt(sko, eu), handle: sko.handle, namn: sko.namn.slice(0, 80), typ: sko.typ, farg: sko.farg, bild: sko.bilder.fri ?? sko.bilder.kort, form: sko.bilder.fri ? sko.bilder.form : null, vitt: sko.bilder.fri ? null : (sko.bilder.vitt ?? null),
  pris: (sko.storlekar.find((s) => s.eu === eu)?.pris ?? sko.pris).belopp, material: sko.material.ovandel ?? "annat", vader: [...sko.vader] as string[], underlag: [...sko.underlag] as string[],
});
