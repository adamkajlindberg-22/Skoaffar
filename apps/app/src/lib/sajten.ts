import { skrivOnskan, type Fotpar } from "@kardua/passform";
import type { Sko } from "@kardua/shopify";
import { adress } from "./server";
import { sprak } from "./texter";

/* Det som bara sajten kan. Saknas adressen finns inget att länka till, och då visas ingen länk. */
const pa = (vag: string, bas: string | null) => (bas ? `${bas}${vag}` : null);

/** Måttbladet att skriva ut, på kundens språk. */
export const mattblad = (bas = adress): string | null => pa(`/matt/mattblad-${sprak}.pdf`, bas);

const skovag = (sko: Pick<Sko, "kategori" | "handle">) => `/${sprak}/${sprak === "sv" ? "skor" : "shoes"}/${sko.kategori}/${sko.handle}`;

/** Skons sida på sajten, för den som vill skicka den till någon. Storleken följer med, men mottagarens egna mått går före. */
export const skolank = (sko: Pick<Sko, "kategori" | "handle">, eu: number | null, bas = adress): string | null => pa(`${skovag(sko)}${eu ? `?delad=${eu}` : ""}`, bas);

/** Skorna man har gillat, till den som ska köpa dem. Måtten ligger efter #, och den delen skickas aldrig till någon server. */
export const onskelank = (skor: readonly string[], par: Fotpar | null, bas = adress): string | null =>
  pa(`/${sprak}/${sprak === "sv" ? "skor" : "shoes"}?urval=${skor.slice(0, 24).join(",")}&sitter=0#lista?${skrivOnskan(par && { namn: "", par })}`, bas);

/** Skons sida på sajten, med kameran redo att ställa skon på golvet i rätt storlek. */
export const pagolvet = (sko: Pick<Sko, "kategori" | "handle" | "modell">, eu: number, bas = adress): string | null =>
  sko.modell ? pa(`${skovag(sko)}?golv=${eu}`, bas) : null;

/* Sidorna som svarar på praktiska frågor. Adresserna är de som står i sajtens src/i18n/routing.ts. */
const sidor = {
  konto: ["/konto", "/account"], kundservice: ["/kundservice", "/customer-service"], frakt: ["/frakt-och-retur", "/shipping-and-returns"],
  angra: ["/angra", "/withdraw"], villkor: ["/kopvillkor", "/terms"], reklamation: ["/reklamation", "/complaints"],
  integritet: ["/integritet", "/privacy"],
} as const;
export type Sida = keyof typeof sidor;

/** Länken som tar med allt sparat till sajten på en annan enhet. Koden ligger efter #, och den delen skickas aldrig till någon server. */
export const flyttlank = (kod: string, bas = adress): string | null => pa(`/${sprak}${sidor.konto[sprak === "sv" ? 0 : 1]}#flytt?d=${kod}`, bas);

/** En sida på sajten, på kundens språk. */
export const sidlank = (sida: Sida, bas = adress): string | null => pa(`/${sprak}${sidor[sida][sprak === "sv" ? 0 : 1]}`, bas);
