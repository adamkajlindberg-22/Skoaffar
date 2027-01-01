import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { databas } from "@/lib/server/data";
import { brev, kundmejl, skicka } from "@/lib/server/mejl";
import { lasJson } from "@/lib/server/kropp";
import { broms } from "@/lib/server/kvot";
import { egenBegaran, ipAv } from "@/lib/server/ursprung";

const Angra = z.object({ ordernummer: z.string().trim().min(2).max(40).regex(/^[#\w\- ]+$/), epost: z.email().max(200), skor: z.string().trim().max(300).default(""), namn: z.string().trim().max(120).default(""), sprak: z.enum(["sv", "en"]).default("sv") });
const Orsak = z.object({ id: z.uuid(), orsak: z.enum(["for_liten", "for_stor", "inte_som_bilden", "angrade", "fel_vara", "annat"]) });
const nej = (fel: string, status: number) => NextResponse.json({ fel, mejl: kundmejl() }, { status });

/* En enkel broms mot skräp. Den ska aldrig hindra en riktig kund, så gränsen är hög. */
const senaste = new Map<string, number[]>();
function forManga(ip: string) {
  const nu = Date.now();
  const l = (senaste.get(ip) ?? []).filter((t) => nu - t < 3600e3);
  l.push(nu);
  senaste.set(ip, l);
  if (senaste.size > 5000) senaste.clear();
  return l.length > 20;
}

const kvitto = {
  sv: (o: string, tid: string, skor: string) => ({ amne: `Du har ångrat köpet ${o}`, ...brev({ sprak: "sv", rubrik: "Du har ångrat köpet.", rader: [["Ordernummer", o], ["Gäller", skor || "Hela köpet"], ["Mottaget", tid]], stycken: ["Vi har tagit emot att du ångrar dig. Det här är ditt kvitto.", "Vi hör av oss inom två arbetsdagar med hur du skickar tillbaka skorna.", "Du får pengarna tillbaka inom 14 dagar från att du ångrade dig, men vi får vänta tills skorna har kommit tillbaka eller du har visat att de är skickade."] }) }),
  en: (o: string, tid: string, skor: string) => ({ amne: `You have withdrawn from order ${o}`, ...brev({ sprak: "en", rubrik: "You have withdrawn.", rader: [["Order number", o], ["Applies to", skor || "The whole purchase"], ["Received", tid]], stycken: ["We have received your withdrawal. This is your receipt.", "We will get back to you within two working days about how to return the shoes.", "You get your money back within 14 days of withdrawing, but we may wait until the shoes have arrived or you have shown that they are sent."] }) }),
};

/** Ångrar ett köp. Ordernummer och e-post räcker, ingen inloggning och ingen orsak. */
export async function POST(req: NextRequest) {
  if (!egenBegaran(req)) return nej("ursprung", 403);
  const f = Angra.safeParse(await lasJson(req));
  if (!f.success) return nej("falt", 400);
  if (forManga(ipAv(req))) return nej("tak", 429);
  const { ordernummer, epost, namn, sprak } = f.data;
  /* Texten hamnar i ett mejl från oss. Länkar hör inte hemma där. */
  const skor = f.data.skor.replace(/\s+/g, " ").replace(/\b(?:https?:\/\/|www\.)\S+|\b[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}\/\S*/gi, "").trim();
  const tid = new Date().toLocaleString(sprak === "sv" ? "sv-SE" : "en-GB", { timeZone: "Europe/Stockholm", dateStyle: "long", timeStyle: "short" });
  const db = databas();
  const rad = db ? await db.from("angra").insert({ ordernummer, epost, skor: skor || null, namn: namn || null, sprak }).select("id").single() : null;
  const id = rad?.data?.id as string | undefined;
  const oss = kundmejl();
  const tillOss = oss ? await skicka({ till: oss, amne: `Ångrat köp ${ordernummer}`, text: `Ordernummer: ${ordernummer}\nGäller: ${skor || "hela köpet"}\nE-post: ${epost}\nNamn: ${namn || "inte angivet"}\nMottaget: ${tid}`, svaraTill: epost }) === "skickat" : false;
  /* Kunden får aldrig höra att det gick bra om vi inte har kvar uppgiften någonstans. */
  if (!id && !tillOss) return nej("stangt", 503);
  /* Ärendet finns i databasen men ingen hos oss har fått veta det. npm run koll säger också till. */
  if (!tillOss) console.error(`Ångra: ärendet ${id} är sparat, men mejlet till er gick inte i väg.`);
  /* Ångra får aldrig stoppas. Däremot skickar vi inte hur många kvitton som helst till samma adress. */
  const mangakvitton = await broms("angrakvitto", 5, epost);
  const skickat = !mangakvitton && (await skicka({ till: epost, ...kvitto[sprak](ordernummer, tid, skor), svaraTill: oss ?? undefined })) === "skickat";
  if (db && id && (skickat || tillOss)) await db.from("angra").update({ kvitto_skickat: skickat, meddelat: tillOss }).eq("id", id);
  return NextResponse.json({ ok: true, id: id ?? null, kvitto: skickat, tid, mejl: oss });
}

/** Orsaken är frivillig och frågas först när köpet redan är ångrat. */
export async function PATCH(req: NextRequest) {
  if (!egenBegaran(req)) return nej("ursprung", 403);
  const f = Orsak.safeParse(await lasJson(req));
  const db = databas();
  if (!f.success || !db) return nej("falt", 400);
  const { error } = await db.from("angra").update({ orsak: f.data.orsak }).eq("id", f.data.id).is("orsak", null);
  return error ? nej("nat", 502) : NextResponse.json({ ok: true });
}
