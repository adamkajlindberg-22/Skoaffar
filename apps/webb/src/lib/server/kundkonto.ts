import "server-only";
import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { z } from "zod";
import { dekryptera, harHemlighet, kryptera, slump } from "./hemlig";
import { baraHttps } from "./kakor";

/** Inloggningen är Shopifys kundkonto: e-post och en engångskod. Vi ser aldrig något lösenord. */
export const harKonto = () => Boolean(process.env.SHOPIFY_DOMAN && process.env.SHOPIFY_KUNDKLIENT && harHemlighet());

const KONTO = "kardua_konto";
const RESA = "kardua_inloggning";
const kaka = { httpOnly: true, sameSite: "lax", secure: baraHttps, path: "/" } as const;

const Session = z.object({ tillgang: z.string(), fornya: z.string(), id: z.string(), kundId: z.string(), slut: z.number() });
type Session = z.infer<typeof Session>;
const Resa = z.object({ state: z.string(), nonce: z.string(), verifier: z.string(), till: z.string() });

/** Shopify sa nej: biljetten gäller inte längre. Allt annat som går fel betyder att Shopify inte går att nå, och då är kunden fortfarande inloggad. */
export class Avvisad extends Error {}

const Oidc = z.object({ issuer: z.string(), authorization_endpoint: z.url(), token_endpoint: z.url(), end_session_endpoint: z.url() });
const Api = z.object({ graphql_api: z.url() });
const upptack = async <T,>(vag: string, form: z.ZodType<T>): Promise<T> => {
  const svar = await fetch(`https://${process.env.SHOPIFY_DOMAN}/.well-known/${vag}`, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(8000) });
  if (!svar.ok) throw new Error(`Shopify svarade ${svar.status}`);
  return form.parse(await svar.json());
};

export const sajt = (ursprung: string) => process.env.KARDUA_ADRESS ?? ursprung;
const aterTill = (ursprung: string) => `${sajt(ursprung)}/api/konto/klar`;
/** Bara vägar på vår egen sajt, så att inloggningen inte kan skicka kunden någon annanstans. */
export const egenVag = (v: string | null): string => (v && /^\/(sv|en)(\/[\w\-/]*)?$/.test(v) ? v : "/sv/konto");

export async function borjaInloggning(ursprung: string, till: string): Promise<string> {
  const { authorization_endpoint } = await upptack("openid-configuration", Oidc);
  const resa = { state: slump(), nonce: slump(), verifier: slump(48), till };
  (await cookies()).set(RESA, kryptera(resa, "resa"), { ...kaka, path: "/api/konto", maxAge: 900 });
  const url = new URL(authorization_endpoint);
  url.search = new URLSearchParams({
    scope: "openid email customer-account-api:full", client_id: process.env.SHOPIFY_KUNDKLIENT!, response_type: "code", redirect_uri: aterTill(ursprung), state: resa.state, nonce: resa.nonce,
    code_challenge: createHash("sha256").update(resa.verifier).digest("base64url"), code_challenge_method: "S256", locale: till.startsWith("/en") ? "en" : "sv",
  }).toString();
  return url.toString();
}

const Token = z.object({ access_token: z.string(), refresh_token: z.string(), expires_in: z.number(), id_token: z.string().optional() });
async function token(ursprung: string, falt: Record<string, string>) {
  const { token_endpoint } = await upptack("openid-configuration", Oidc);
  const klient = process.env.SHOPIFY_KUNDKLIENT!;
  const hemlig = process.env.SHOPIFY_KUNDHEMLIGHET;
  const svar = await fetch(token_endpoint, {
    method: "POST", signal: AbortSignal.timeout(10_000),
    headers: { "Content-Type": "application/x-www-form-urlencoded", Origin: sajt(ursprung), "User-Agent": "Kardua", ...(hemlig ? { Authorization: `Basic ${Buffer.from(`${klient}:${hemlig}`).toString("base64")}` } : {}) },
    body: new URLSearchParams({ client_id: klient, ...falt }),
  });
  if (svar.status === 400 || svar.status === 401) throw new Avvisad(`Inloggningen svarade ${svar.status}`);
  if (!svar.ok) throw new Error(`Inloggningen svarade ${svar.status}`);
  return Token.parse(await svar.json());
}

/* Biljetten kommer direkt från Shopify över TLS i samma anrop. Därför räcker det att läsa innehållet och jämföra nonce. */
const lasBiljett = (jwt: string) => z.object({ nonce: z.string().optional(), sub: z.union([z.string(), z.number()]).optional() }).parse(JSON.parse(Buffer.from(jwt.split(".")[1] ?? "", "base64url").toString("utf8")));

const spara = async (s: Session) => { (await cookies()).set(KONTO, kryptera(s, "konto"), { ...kaka, maxAge: 60 * 60 * 24 * 30 }); };

/** Sidan kunden kom från. Då hamnar den som avbryter på sitt eget språk. */
export const resansMal = async (): Promise<string> => { const r = Resa.safeParse(dekryptera((await cookies()).get(RESA)?.value, "resa")); return r.success ? r.data.till : "/sv/konto"; };

export async function slutforInloggning(ursprung: string, code: string, state: string): Promise<string> {
  const kakor = await cookies();
  const resa = Resa.safeParse(dekryptera(kakor.get(RESA)?.value, "resa"));
  kakor.set(RESA, "", { ...kaka, path: "/api/konto", maxAge: 0 });
  if (!resa.success || resa.data.state !== state) throw new Avvisad("Inloggningen hör inte ihop med den här webbläsaren");
  const t = await token(ursprung, { grant_type: "authorization_code", redirect_uri: aterTill(ursprung), code, code_verifier: resa.data.verifier });
  if (!t.id_token || lasBiljett(t.id_token).nonce !== resa.data.nonce) throw new Avvisad("Fel biljett");
  const kund = await fraga(t.access_token, "query { customer { id } }", z.object({ customer: z.object({ id: z.string() }) }));
  await spara({ tillgang: t.access_token, fornya: t.refresh_token, id: t.id_token, kundId: kund.customer.id.split("/").at(-1)!, slut: Date.now() + t.expires_in * 1000 });
  return resa.data.till;
}

async function fraga<T>(tillgang: string, query: string, form: z.ZodType<T>, variables: Record<string, unknown> = {}): Promise<T> {
  const { graphql_api } = await upptack("customer-account-api", Api);
  const svar = await fetch(graphql_api, { method: "POST", headers: { "Content-Type": "application/json", Authorization: tillgang }, body: JSON.stringify({ query, variables }), cache: "no-store", signal: AbortSignal.timeout(10_000) });
  if (svar.status === 401) throw new Avvisad("Kundkontot svarade 401");
  if (!svar.ok) throw new Error(`Kundkontot svarade ${svar.status}`);
  const { data, errors } = (await svar.json()) as { data?: unknown; errors?: { message: string }[] };
  if (errors?.length || !data) throw new Error(errors?.[0]?.message ?? "Tomt svar");
  return form.parse(data);
}

/* Kontosidan frågar på två ställen samtidigt. Går biljetten bara att förnya en gång skulle den andra frågan få nej och logga ut kunden. Därför delar de på svaret en stund. */
const fornyas = new Map<string, ReturnType<typeof token>>();
function fornyad(ursprung: string, biljett: string) {
  const finns = fornyas.get(biljett);
  if (finns) return finns;
  const ny = token(ursprung, { grant_type: "refresh_token", refresh_token: biljett });
  fornyas.set(biljett, ny);
  ny.then(() => setTimeout(() => fornyas.delete(biljett), 30_000).unref(), () => fornyas.delete(biljett));
  return ny;
}

/** En ny biljett. Säger Shopify nej är kunden utloggad. */
async function fornya(ursprung: string, s: Session): Promise<Session | null> {
  try {
    const t = await fornyad(ursprung, s.fornya);
    const ny = { ...s, tillgang: t.access_token, fornya: t.refresh_token, slut: Date.now() + t.expires_in * 1000 };
    await spara(ny);
    return ny;
  } catch (e) {
    if (!(e instanceof Avvisad)) throw e;
    /* Kakan får ligga kvar. En annan server kan ha förnyat biljetten i samma ögonblick, och då skulle vi kasta den nya och logga ut kunden. */
    return null;
  }
}

const sparad = async (): Promise<Session | null> => {
  if (!harKonto()) return null;
  const s = Session.safeParse(dekryptera((await cookies()).get(KONTO)?.value, "konto"));
  return s.success ? s.data : null;
};

/** Den som är inloggad, med en förnyad biljett när den gamla håller på att gå ut. Bara i anrop som får skriva kakor. Kastar när Shopify inte går att nå: då vet vi inte, och kunden ska inte loggas ut för det. */
export async function session(ursprung: string): Promise<Session | null> {
  const s = await sparad();
  return !s || s.slut > Date.now() + 60_000 ? s : fornya(ursprung, s);
}

/** Loggar ut här och ger adressen som loggar ut hos Shopify. */
export async function loggaUt(ursprung: string, till: string): Promise<string> {
  const kakor = await cookies();
  const s = Session.safeParse(dekryptera(kakor.get(KONTO)?.value, "konto"));
  kakor.set(KONTO, "", { ...kaka, maxAge: 0 });
  if (!s.success) return `${sajt(ursprung)}${till}`;
  const { end_session_endpoint } = await upptack("openid-configuration", Oidc);
  const url = new URL(end_session_endpoint);
  url.search = new URLSearchParams({ id_token_hint: s.data.id, post_logout_redirect_uri: `${sajt(ursprung)}${till}` }).toString();
  return url.toString();
}

const Pengar = z.object({ amount: z.string(), currencyCode: z.string() });
const Kundsvar = z.object({ customer: z.object({
  firstName: z.string().nullable(), emailAddress: z.object({ emailAddress: z.string().nullable() }).nullable(),
  orders: z.object({ nodes: z.array(z.object({ id: z.string(), name: z.string(), processedAt: z.string(), fulfillmentStatus: z.string().nullable(), cancelledAt: z.string().nullish(), statusPageUrl: z.string(), totalPrice: Pengar, lineItems: z.object({ nodes: z.array(z.object({ title: z.string(), variantTitle: z.string().nullable(), quantity: z.number(), image: z.object({ url: z.string() }).nullish() })) }) })) }),
}) });

export interface Order { id: string; nummer: string; datum: string; status: string; lank: string; summa: { belopp: number; valuta: string }; rader: { namn: string; detalj: string | null; antal: number; bild: string | null }[] }
export interface Kontouppgifter { namn: string | null; epost: string | null; ordrar: Order[]; kopIManaden: number }

/** Namn och ordrar, eller null för den som är utloggad. Har biljetten slutat gälla i förtid provar vi en ny innan vi säger det. */
export async function kontot(ursprung: string): Promise<Kontouppgifter | null> {
  const s = await session(ursprung);
  if (!s) return null;
  try { return await kontouppgifter(s); } catch (e) {
    if (!(e instanceof Avvisad)) throw e;
    const ny = await fornya(ursprung, s);
    return ny && kontouppgifter(ny);
  }
}

async function kontouppgifter(s: Session): Promise<Kontouppgifter> {
  const { customer: k } = await fraga(s.tillgang, `query Konto { customer { firstName emailAddress { emailAddress } orders(first: 20, sortKey: PROCESSED_AT, reverse: true) { nodes { id name processedAt fulfillmentStatus cancelledAt statusPageUrl totalPrice { amount currencyCode } lineItems(first: 20) { nodes { title variantTitle quantity image { url } } } } } } }`, Kundsvar);
  const manad = new Date().toISOString().slice(0, 7);
  const ordrar = k.orders.nodes.map((o): Order => ({ id: o.id, nummer: o.name, datum: o.processedAt, status: o.cancelledAt ? "CANCELLED" : (o.fulfillmentStatus ?? "UNFULFILLED"), lank: o.statusPageUrl, summa: { belopp: Number(o.totalPrice.amount), valuta: o.totalPrice.currencyCode }, rader: o.lineItems.nodes.map((r) => ({ namn: r.title, detalj: r.variantTitle, antal: r.quantity, bild: r.image?.url ?? null })) }));
  return { namn: k.firstName, epost: k.emailAddress?.emailAddress ?? null, ordrar, kopIManaden: ordrar.filter((o) => o.datum.startsWith(manad) && o.status !== "CANCELLED").length };
}

/** Vem som frågar, för kvoterna. Går Shopify inte att nå räknas inga extra bilder. */
export async function vem(ursprung: string): Promise<{ kundId: string | null; kopIManaden: number }> {
  const s = await session(ursprung).catch(sparad);
  if (!s) return { kundId: null, kopIManaden: 0 };
  const kopIManaden = await kontouppgifter(s).then((k) => k.kopIManaden, () => 0);
  return { kundId: s.kundId, kopIManaden };
}
