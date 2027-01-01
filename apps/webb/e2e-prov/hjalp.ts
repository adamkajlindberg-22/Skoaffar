import { createHmac } from "node:crypto";
import { expect, type APIRequestContext, type Page } from "@playwright/test";
import { avbruten } from "../e2e/motor";

export const TJANSTER = "http://localhost:3106";
/** Styr låtsastjänsterna. Shopify som inte svarar: { shopify: "nere" }. Se prov/tjanster.mjs. */
export const styr = async (vad: object) => { const r = await fetch(`${TJANSTER}/styr`, { method: "POST", body: JSON.stringify(vad) }); expect(r.ok).toBe(true); };
export const lage = async () => (await fetch(`${TJANSTER}/styr`)).json() as Promise<{ mejl: { to: string[]; subject: string; text: string; html: string }[]; anrop: Record<string, number>; fel: string[] }>;

export interface Provsko { handle: string; kategori: string; namn: string; rubrik: { sv: string; en: string }; typ: string; pris: { belopp: number }; syskon: string[]; bilder: { kort: string; vitt?: object; fri: string | null; rontgen: string }; storlekar: { eu: number; variantId: string; iLager: boolean; matt: { inreLangd: number } | null; pris?: { belopp: number } }[] }
export const skorna = async (request: APIRequestContext, sprak = "sv"): Promise<Provsko[]> => ((await (await request.get(`/api/skor/${sprak}`)).json()) as { skor: Provsko[] }).skor;
export const adressen = (s: Provsko, sprak: "sv" | "en" = "sv") => `/${sprak}/${sprak === "sv" ? "skor" : "shoes"}/${s.kategori}/${s.handle}`;

/** Loggar in som låtsaskunden. Kund 7001 heter Alva och har tre ordrar. Med ett eget nummer blir det en ny kund, så att två prov inte rör samma konto. */
export async function loggaIn(page: Page, sprak: "sv" | "en" = "sv", kund?: string) {
  if (kund) await page.context().addCookies([{ name: "prov_kund", value: kund, domain: "localhost", path: "/" }]);
  await page.goto(`/api/konto/in?till=/${sprak}/${sprak === "sv" ? "konto" : "account"}`);
  await expect(page).toHaveURL(/\/(konto|account)/);
}
/** Allt som går fel i webbläsaren samlas här. Ett test avslutas med expect(fel).toEqual([]). */
export function felen(page: Page): string[] {
  const fel: string[] = [];
  page.on("pageerror", (e) => { if (!avbruten(e.message)) fel.push(e.message); });
  page.on("console", (m) => { if (m.type() === "error" && !avbruten(m.text()) && !m.location().url.startsWith(TJANSTER)) fel.push(`${m.text()} ${m.location().url}`); });
  return fel;
}
/** Ett meddelande från Shopify, signerat som deras. */
export async function shopify(request: APIRequestContext, amne: string, data: object, hemlighet = "prov-webhook") {
  const kropp = JSON.stringify(data);
  return request.post("/api/shopify", { data: kropp, headers: { "Content-Type": "application/json", "X-Shopify-Topic": amne, "X-Shopify-Hmac-Sha256": createHmac("sha256", hemlighet).update(kropp).digest("base64") } });
}
export const mejlTill = async (adress: string) => (await lage()).mejl.filter((m) => m.to.includes(adress));

/** En påhittad adress på nätet. Spärrarna räknar per adress och dygn. */
export const egenAdress = () => `10.${Array.from({ length: 3 }, () => Math.floor(Math.random() * 254) + 1).join(".")}`;
