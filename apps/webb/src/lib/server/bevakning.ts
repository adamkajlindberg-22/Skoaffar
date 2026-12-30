import "server-only";
import { hamtaProdukt, kortnamn, type Helsko, type Sprak } from "@kardua/shopify";
import { getPathname } from "@/i18n/navigation";
import { butik, oppen } from "@/lib/butik";
import { databas } from "./data";
import { brev, harMejl, skicka } from "./mejl";

/** Går det att lova ett mejl? Det kräver databasen, mejlen och Shopify, som hör av sig när lagret ändras. */
export const kanBevaka = () => databas() !== null && harMejl() && butik() !== null && Boolean(process.env.SHOPIFY_WEBHOOKHEMLIGHET);

/* Färgen ligger efter två streck när en produkt har flera färger. Shopify känner bara till det som står före. */
const produkten = (handle: string) => handle.split("--")[0]!;

export interface Bevakning { epost: string; handle: string; eu: number; sprak: Sprak }

/** Så många skor en adress kan vänta på samtidigt. */
const MEST = 20;

export async function bevaka({ epost, handle, eu, sprak }: Bevakning): Promise<boolean> {
  const db = databas();
  if (!db) return false;
  const adress = epost.toLowerCase();
  const { data } = await db.from("bevakning").select("id").eq("epost", adress).limit(MEST);
  if ((data?.length ?? 0) >= MEST) return false;
  const { error } = await db.from("bevakning").upsert({ epost: adress, handle, produkt: produkten(handle), eu, sprak, skapad: new Date().toISOString() }, { onConflict: "epost,handle,eu" });
  return !error;
}

const texter = {
  sv: (s: Helsko, eu: string) => ({ amne: `${kortnamn(s.namn, 40)} finns i ${eu} igen`, rubrik: `Nu finns ${eu}.`, stycken: [`Du bad oss säga till. ${kortnamn(s.namn, 48)}, ${s.rubrik.sv.toLowerCase()}, finns i storlek ${eu} igen.`], knapp: "Se skon", sist: "Det här är det enda mejlet. Din adress är redan borttagen hos oss." }),
  en: (s: Helsko, eu: string) => ({ amne: `${kortnamn(s.namn, 40)} is back in ${eu}`, rubrik: `Size ${eu} is back.`, stycken: [`You asked us to tell you. ${kortnamn(s.namn, 48)}, ${s.rubrik.en.toLowerCase()}, is available in size ${eu} again.`], knapp: "See the shoe", sist: "This is the only e-mail. We have already deleted your address." }),
};

/**
 * Lagret har ändrats för en produkt. Alla som väntar på en storlek som finns igen får sitt mejl, och raden tas bort innan det skickas,
 * så att ingen får två. Går mejlet inte i väg läggs raden tillbaka. Svarar med hur många som inte gick, så att Shopify kan försöka igen.
 */
export async function sagTill(vad: { handle: string } | { id: string }): Promise<number> {
  const db = databas(), b = butik("sv");
  if (!db || !b || !harMejl()) return 0;
  const vantar = async (produkt: string) => {
    const { data, error } = await db.from("bevakning").select("id,epost,handle,eu,sprak").eq("produkt", produkt).limit(500);
    if (error) throw new Error(`Bevakningarna gick inte att läsa: ${error.message}`);
    return (data ?? []) as (Bevakning & { id: string })[];
  };
  let rader = "handle" in vad ? await vantar(vad.handle) : null;
  if (rader && !rader.length) return 0;
  /* Förbi vårt eget minne: det är just det nya lagret vi vill se. */
  const skor = (await hamtaProdukt({ ...b, fetch: (a, v) => fetch(a, { ...v, cache: "no-store" }) }, vad)).filter((s) => !oppen() || !s.exempel);
  if (!skor.length) return 0;
  rader ??= await vantar(produkten(skor[0]!.handle));
  let misslyckade = 0;
  for (const { id, ...rad } of rader) {
    const eu = Number(rad.eu), sko = skor.find((s) => s.handle === rad.handle);
    if (!sko?.storlekar.some((x) => x.eu === eu && x.iLager)) continue;
    const { data: tagen } = await db.from("bevakning").delete().eq("id", id).select("id");
    if (!tagen?.length) continue;
    const { amne, ...innehall } = texter[rad.sprak](sko, String(eu).replace(".", rad.sprak === "sv" ? "," : "."));
    const vag = getPathname({ locale: rad.sprak, href: { pathname: "/skor/[kategori]/[sko]", params: { kategori: sko.kategori, sko: sko.handle }, query: { storlek: eu } } });
    if (await skicka({ till: rad.epost, amne, ...brev({ ...innehall, lank: `${process.env.KARDUA_ADRESS ?? ""}${vag}`, sprak: rad.sprak }) })) continue;
    misslyckade++;
    await db.from("bevakning").upsert({ ...rad, eu, produkt: produkten(rad.handle) }, { onConflict: "epost,handle,eu" });
  }
  return misslyckade;
}
