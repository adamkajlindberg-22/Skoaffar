import { File } from "expo-file-system";
import type { Valtfoto } from "./foto";
import { adress, hamta } from "./server";

const kanda = ["prova", "manad", "delat", "tak", "barn", "naken", "ingen_person", "oklart", "bild", "stangd", "nat"] as const;
export type Studiofel = (typeof kanda)[number];
export type Studiosvar = { ok: true; bild: string; kvar: number | null } | { ok: false; fel: Studiofel };

/** Serverns skäl, om det är ett vi har en text för. En för stor fil är samma sak för kunden som en trasig. */
export const tolkaFel = (fel: unknown): Studiofel => (fel === "stor" ? "bild" : (kanda.find((k) => k === fel) ?? "nat"));

/** Om servern har Studion öppen, och hur många bilder som är kvar. */
export const hamtaStatus = () => hamta<{ oppen: boolean; kvar: number }>("/api/studion");

/** Enda stället som skickar ett foto till Studion: POST /api/studion med foto, sko och läge. Svaret är { bild, kvar } eller { fel }. */
export async function provaIStudion(foto: Valtfoto, handle: string): Promise<Studiosvar> {
  if (!adress) return { ok: false, fel: "stangd" };
  const avbryt = new AbortController();
  const klocka = setTimeout(() => avbryt.abort(), 115_000);
  try {
    /* Expos fetch läser filer som en File, inte som React Natives { uri, name, type }. */
    const fil = process.env.EXPO_OS === "web" ? await (await fetch(foto.uri)).blob() : (new File(foto.uri) as unknown as Blob);
    const form = new FormData();
    form.append("foto", fil, "foto.jpg");
    form.append("sko", handle);
    form.append("lage", "prova");
    const svar = await fetch(`${adress}/api/studion`, { method: "POST", body: form, signal: avbryt.signal });
    const { bild, kvar, fel } = (await svar.json()) as { bild?: unknown; kvar?: unknown; fel?: unknown };
    if (!svar.ok || typeof bild !== "string" || !/^(https?:\/\/|data:image\/|\/)/.test(bild)) return { ok: false, fel: tolkaFel(fel) };
    return { ok: true, bild: bild.startsWith("/") ? `${adress}${bild}` : bild, kvar: typeof kvar === "number" ? kvar : null };
  } catch {
    return { ok: false, fel: "nat" };
  } finally {
    clearTimeout(klocka);
  }
}
