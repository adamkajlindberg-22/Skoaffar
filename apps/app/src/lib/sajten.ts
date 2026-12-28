import type { Sko } from "@kardua/shopify";
import { adress } from "./server";
import { sprak } from "./texter";

/* Det som bara sajten kan. Saknas adressen finns inget att länka till, och då visas ingen länk. */
const pa = (vag: string, bas: string | null) => (bas ? `${bas}${vag}` : null);

/** Måttbladet att skriva ut, på kundens språk. */
export const mattblad = (bas = adress): string | null => pa(`/matt/mattblad-${sprak}.pdf`, bas);

/** Skons sida på sajten, med kameran redo att ställa skon på golvet i rätt storlek. */
export const pagolvet = (sko: Pick<Sko, "kategori" | "handle" | "modell">, eu: number, bas = adress): string | null =>
  sko.modell ? pa(`/${sprak}/${sprak === "sv" ? "skor" : "shoes"}/${sko.kategori}/${sko.handle}?golv=${eu}`, bas) : null;
