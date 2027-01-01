import { texter as delade } from "@kardua/texter";
import { getLocales } from "expo-localization";
import appEn from "../../texter/en.json";
import appSv from "../../texter/sv.json";
import { formatera, type Varden } from "./formatera";

/* Sajtens texter plus de som bara finns i appen, under "app". */
const alla = { sv: { ...delade.sv, ...appSv }, en: { ...delade.en, ...appEn } };
type Texter = typeof alla.sv;
type Vag<T, P extends string = ""> = { [K in keyof T & string]: T[K] extends string ? `${P}${K}` : Vag<T[K], `${P}${K}.`> }[keyof T & string];
export type Nyckel = Vag<Texter>;
export type Sprak = "sv" | "en";

/** Telefonens språk för appen. Saknas språket får man svenska om det finns med i listan, annars engelska. */
export function valjSprak(koder: readonly (string | null | undefined)[]): Sprak {
  const kanda = koder.filter((k): k is Sprak => k === "sv" || k === "en");
  return kanda[0] ?? (koder.some(Boolean) ? "en" : "sv");
}

/* Byter man språk startar appen om, så valet behöver bara göras en gång. Se _layout. */
export const sprak: Sprak = valjSprak(getLocales().map((l) => l.languageCode));

const platt = new Map<string, string>();
const plocka = (o: object, vag: string) => {
  for (const [k, v] of Object.entries(o)) typeof v === "string" ? platt.set(vag + k, v) : plocka(v as object, `${vag}${k}.`);
};
plocka(alla[sprak], "");

export const t = (nyckel: Nyckel, varden?: Varden): string => formatera(platt.get(nyckel) ?? nyckel, varden, skrivTal);
/** För nycklar som byggs av data, till exempel skons färg. */
export const tfri = (nyckel: string, varden?: Varden): string => t(nyckel as Nyckel, varden);

/** Halva storlekar skrivs 42,5 på svenska och 42.5 på engelska. Tal som skickas till t() skrivs redan så. */
export const skrivTal = (n: number): string => String(n).replace("-", "\u2212").replace(".", sprak === "sv" ? "," : ".");

/** "nyfiken på gräs, klack och färg" */
export function rada(delar: readonly string[]): string {
  if (delar.length < 2) return delar[0] ?? "";
  return `${delar.slice(0, -1).join(", ")} ${t("app.och")} ${delar.at(-1)}`;
}
export const versal = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
