import "server-only";
import type { Timme } from "@kardua/passform";
import { stader, type Stad } from "../stader";

interface MetSvar {
  properties: { timeseries: { time: string; data: { instant: { details: { air_temperature?: number } }; next_1_hours?: { details?: { precipitation_amount?: number } }; next_6_hours?: { details?: { precipitation_amount?: number } } } }[] };
}

/** Väder från MET Norway (CC BY 4.0). Vi sparar svaret i en halvtimme och skickar aldrig något om kunden, bara stadens läge. */
export async function hamtaVader(stad: Stad, dag: string): Promise<Timme[]> {
  /* MET Norway kräver att man går att nå. Utan kontaktuppgift frågar vi inte alls. */
  const kontakt = process.env.KARDUA_VADERKONTAKT;
  if (!kontakt) throw new Error("KARDUA_VADERKONTAKT saknas");
  const [, lat, lon] = stader[stad];
  const svar = await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${lat}&lon=${lon}`, {
    headers: { "User-Agent": kontakt },
    next: { revalidate: 1800 },
    signal: AbortSignal.timeout(6000),
  });
  if (!svar.ok) throw new Error(`Vädret svarade ${svar.status}`);
  return tillTimmar((await svar.json()) as MetSvar, dag);
}

const klocka = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" });

export function tillTimmar(svar: MetSvar, dag: string): Timme[] {
  return svar.properties.timeseries.flatMap(({ time, data }) => {
    const grad = data.instant.details.air_temperature;
    const d = Object.fromEntries(klocka.formatToParts(new Date(time)).map((p) => [p.type, p.value]));
    if (grad === undefined || `${d.year}-${d.month}-${d.day}` !== dag) return [];
    const mm = data.next_1_hours?.details?.precipitation_amount ?? (data.next_6_hours?.details?.precipitation_amount ?? 0) / 6;
    return [{ tim: Number(d.hour), grad, mm }];
  });
}
