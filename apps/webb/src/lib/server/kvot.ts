import "server-only";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { databas } from "./data";
import { slump, stampel } from "./hemlig";
import { baraHttps } from "./kakor";
import { ipAv } from "./ursprung";

export type Slag = "studion" | "fraga";
/** delat: många har gjort bilder från samma nät i dag, till exempel på en skola. Kunden själv kan ha alla sina kvar. */
export type Stopp = "prova" | "manad" | "dag" | "delat" | "tak";
interface Kvot { nyckel: string; tak: number; galler_till: string; stopp: Stopp }

const tal = (s: string | undefined, annars: number) => { const n = Number(s); return s && Number.isInteger(n) && n >= 0 ? n : annars; };
/** Två bilder utan konto. Med konto tio i månaden, och tio till för varje köp samma månad. */
const GRANS = { studion: { gast: 2, konto: 10, perKop: 10, ip: 12 }, fraga: { gast: 20, konto: 60, perKop: 0, ip: 60 } } as const;

const dygn = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm" }).format(new Date());
const om = (dagar: number) => new Date(Date.now() + dagar * 864e5).toISOString();

/* Utan databas räknas kvoten i minnet. Det räcker på en utvecklingsdator men inte på en riktig server, där varje instans har sitt eget minne. */
const minne = new Map<string, number>();
export const kanRakna = () => databas() !== null || process.env.NODE_ENV !== "production";

const GAST = "kardua_gast";
async function gast(): Promise<string> {
  const kakor = await cookies();
  const finns = kakor.get(GAST)?.value;
  if (finns && /^[\w-]{22}$/.test(finns)) return finns;
  const ny = slump(16);
  kakor.set(GAST, ny, { httpOnly: true, sameSite: "lax", secure: baraHttps, path: "/api", maxAge: 60 * 60 * 24 * 365 });
  return ny;
}

export interface Vem { kundId: string | null; kopIManaden: number }

async function kvoter(slag: Slag, vem: Vem, req: NextRequest): Promise<Kvot[]> {
  const d = dygn();
  const g = GRANS[slag];
  const ip = stampel(`${d}|${ipAv(req)}`, "ip");
  const egen: Kvot = vem.kundId
    ? slag === "studion"
      ? { nyckel: `studion:k:${vem.kundId}:${d.slice(0, 7)}`, tak: g.konto + g.perKop * vem.kopIManaden, galler_till: om(40), stopp: "manad" }
      : { nyckel: `fraga:k:${vem.kundId}:${d}`, tak: g.konto, galler_till: om(2), stopp: "dag" }
    : slag === "studion"
      ? { nyckel: `studion:g:${await gast()}`, tak: g.gast, galler_till: om(365), stopp: "prova" }
      : { nyckel: `fraga:g:${await gast()}:${d}`, tak: g.gast, galler_till: om(2), stopp: "dag" };
  return [
    egen,
    { nyckel: `${slag}:ip:${ip}`, tak: g.ip, galler_till: om(2), stopp: slag === "studion" ? "delat" : "dag" },
    { nyckel: `${slag}:alla:${d}`, tak: slag === "studion" ? tal(process.env.KARDUA_STUDIOTAK, 200) : tal(process.env.KARDUA_FRAGETAK, 1000), galler_till: om(2), stopp: "tak" },
  ];
}

/** Spärr per dygn för formulär utan egen kvot, per IP-adress eller per mejladress. true: för många. Går räknaren inte att läsa släpps kunden fram. */
export async function broms(namn: string, tak: number, vem: NextRequest | string): Promise<boolean> {
  const db = databas();
  if (!db) return false;
  const nyckel = typeof vem === "string" ? `${namn}:till:${stampel(`${dygn()}|${vem.toLowerCase()}`, "ip")}` : `${namn}:ip:${stampel(`${dygn()}|${ipAv(vem)}`, "ip")}`;
  const { data, error } = await db.rpc("dra_kvot", { p_kvoter: [{ nyckel, tak, galler_till: om(2) }], p_antal: 1 });
  return !error && !!data;
}

export type Drag = { ok: true; kvar: number; ater: () => Promise<void> } | { ok: false; stopp: Stopp };

/**
 * Drar från kundens kvot, spärren per IP-adress och dygnstaket i ett svep. Är något slut dras ingenting.
 * ater lämnar tillbaka kundens egen fråga eller bild när det inte blev något. Spärren per IP-adress och dygnstaket står kvar: AI-anropet har redan kostat,
 * och annars kan någon skicka sådant som alltid får nej hur länge som helst.
 */
export async function dra(slag: Slag, antal: number, vem: Vem, req: NextRequest): Promise<Drag> {
  const lista = await kvoter(slag, vem, req);
  const db = databas();
  const egen = lista[0]!;
  if (!db) {
    const slut = lista.find((k) => (minne.get(k.nyckel) ?? 0) + antal > k.tak);
    if (slut) return { ok: false, stopp: slut.stopp };
    for (const k of lista) minne.set(k.nyckel, (minne.get(k.nyckel) ?? 0) + antal);
    return { ok: true, kvar: egen.tak - minne.get(egen.nyckel)!, ater: async () => void minne.set(egen.nyckel, Math.max(0, (minne.get(egen.nyckel) ?? 0) - antal)) };
  }
  const { data: slut, error } = await db.rpc("dra_kvot", { p_kvoter: lista.map(({ nyckel, tak, galler_till }) => ({ nyckel, tak, galler_till })), p_antal: antal });
  if (error) throw new Error(`Kvoten gick inte att läsa: ${error.message}`);
  if (slut) return { ok: false, stopp: lista.find((k) => k.nyckel === slut)?.stopp ?? "tak" };
  const { data: brukat } = await db.rpc("las_kvot", { p_nyckel: egen.nyckel });
  return { ok: true, kvar: Math.max(0, egen.tak - Number(brukat ?? 0)), ater: async () => { await db.rpc("ater_kvot", { p_nycklar: [egen.nyckel], p_antal: antal }); } };
}

/** Hur många bilder som är kvar, utan att dra något. */
export async function kvar(slag: Slag, vem: Vem, req: NextRequest): Promise<number> {
  const egen = (await kvoter(slag, vem, req))[0]!;
  const db = databas();
  const brukat = db ? Number((await db.rpc("las_kvot", { p_nyckel: egen.nyckel })).data ?? 0) : (minne.get(egen.nyckel) ?? 0);
  return Math.max(0, egen.tak - brukat);
}
