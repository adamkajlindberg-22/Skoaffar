import { matfel, type Fotpar, type Passvar } from "@kardua/passform";
import { tomKund, type Hyllform, type Hyllsko, type Kund, type Person } from "./kund";

/**
 * Mått, hylla och smak i en länk, från en enhet till en annan. Allt ligger efter # i adressen, och den delen skickas aldrig till någon server.
 * Egna foton följer inte med, för de får inte plats.
 */
const LANGST = 24_000;
const LANGST_UPPACKAD = 400_000;

const tillText = (b: Uint8Array) => btoa(Array.from(b, (x) => String.fromCharCode(x)).join("")).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const franText = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

async function genom(data: Uint8Array<ArrayBuffer>, strom: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const lasare = new Blob([data]).stream().pipeThrough(strom).getReader();
  const delar: Uint8Array[] = [];
  let langd = 0;
  for (;;) {
    const { done, value } = await lasare.read();
    if (done) break;
    langd += value.length;
    /* En liten länk ska inte kunna packa upp sig till något jättestort. */
    if (langd > LANGST_UPPACKAD) { await lasare.cancel(); throw new Error("för stor"); }
    delar.push(value);
  }
  const allt = new Uint8Array(langd);
  let i = 0;
  for (const d of delar) { allt.set(d, i); i += d.length; }
  return allt;
}

const DAG = 86_400_000;
const tillDag = (d: string) => Math.round(Date.parse(`${d}T00:00:00Z`) / DAG);
const franDag = (n: unknown): string | null => (typeof n === "number" && Number.isInteger(n) && n > 10_000 && n < 40_000 ? new Date(n * DAG).toISOString().slice(0, 10) : null);

/** Första siffran säger om resten är hoppackad. */
export async function skrivFlytt(k: Kund): Promise<string> {
  const kort = {
    a: k.aktiv, c: k.stad,
    p: k.personer.map((p) => [p.id, p.namn, p.par.vanster.langd, p.par.vanster.bredd ?? 0, p.par.hoger.langd, p.par.hoger.bredd ?? 0, p.par.metod === "sko" ? 1 : 0, p.uppdaterad]),
    h: k.hylla.map((s) => [s.id, s.handle, s.namn, s.bild?.startsWith("data:") ? null : s.bild, s.form, s.eu, s.inre ?? null, s.pris, s.material, s.vader, s.underlag, s.burna.map(tillDag), s.forut, s.vardad && tillDag(s.vardad), s.paVag ? 1 : 0, tillDag(s.tillagd), s.svar, s.kom ? tillDag(s.kom) : null]),
    s: k.svep.map((s) => [s.handle, s.ja ? 1 : 0]),
  };
  const data = new TextEncoder().encode(JSON.stringify(kort));
  return typeof CompressionStream === "undefined" ? `0${tillText(data)}` : `1${tillText(await genom(data, new CompressionStream("deflate-raw")))}`;
}

const ren = (v: unknown, langst: number) => (typeof v === "string" ? v.replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, langst) : "");
const ord = (v: unknown) => (typeof v === "string" && /^[\w-]{1,120}$/.test(v) ? v : null);
const tal = (v: unknown, min: number, max: number) => (typeof v === "number" && v >= min && v <= max ? v : null);
const lista = (v: unknown, langst: number): unknown[] => (Array.isArray(v) ? v.slice(0, langst) : []);
const ett = <T extends string>(v: unknown, av: readonly T[]) => (av.includes(v as T) ? (v as T) : null);
const former = ["lag", "hog", "ballerina", "hel", "skaft"] as const satisfies readonly Hyllform[];
const svaren = ["for_liten", "lite_liten", "perfekt", "lite_stor", "for_stor"] as const satisfies readonly Passvar[];

function person(v: unknown): Person[] {
  const [id, namn, vl, vb, hl, hb, sko, nar] = lista(v, 8);
  const metod: Fotpar["metod"] = sko ? "sko" : "linjal";
  const fot = (l: unknown, b: unknown) => { const langd = tal(l, 100, 360); const bredd = tal(b, 40, 160); return langd === null ? null : { langd, fel: matfel[metod], ...(bredd && { bredd }) }; };
  const vanster = fot(vl, vb);
  const hoger = fot(hl, hb);
  const nyckel = ord(id);
  return nyckel && vanster && hoger ? [{ id: nyckel, namn: ren(namn, 40), par: { vanster, hoger, metod }, uppdaterad: typeof nar === "string" && !Number.isNaN(Date.parse(nar)) ? nar : new Date(0).toISOString() }] : [];
}

function sko(v: unknown): Hyllsko[] {
  const [id, handle, namn, bild, form, eu, inre, pris, material, vader, underlag, burna, forut, vardad, paVag, tillagd, svar, kom] = lista(v, 18);
  const nyckel = ord(id);
  const heter = ren(namn, 80);
  if (!nyckel || !heter) return [];
  const orden = (l: unknown) => lista(l, 8).flatMap((x) => ord(x) ?? []);
  return [{
    id: nyckel, handle: ord(handle), namn: heter, form: ett(form, former),
    /* Bara våra egna bilder. En länk får inte hämta något från en främmande adress. */
    bild: typeof bild === "string" && /^(\/bilder\/[\w-]+\.webp|https:\/\/cdn\.shopify\.com\/[\w\-./?=&%]+)$/.test(bild) ? bild : null,
    eu: tal(eu, 15, 55), inre: tal(inre, 80, 420), pris: tal(pris, 0, 99_999), material: ord(material) ?? "annat", vader: orden(vader), underlag: orden(underlag),
    burna: lista(burna, 3000).flatMap((d) => franDag(d) ?? []), forut: Math.round(tal(forut, 0, 5000) ?? 0), vardad: franDag(vardad), paVag: !!paVag, kom: franDag(kom) ?? undefined, tillagd: franDag(tillagd) ?? "2026-01-01", svar: ett(svar, svaren),
  }];
}

/** Läser en länk. Allt kontrolleras, för vem som helst kan ha skrivit den. Säger null när den är trasig eller tom. */
export async function lasFlytt(text: string | null): Promise<Kund | null> {
  if (!text || text.length > LANGST || !/^[01][\w-]+$/.test(text)) return null;
  try {
    const data = franText(text.slice(1));
    const rak = text[0] === "1" ? await genom(data, new DecompressionStream("deflate-raw")) : data;
    const k = JSON.parse(new TextDecoder().decode(rak)) as Record<string, unknown> | null;
    if (!k || typeof k !== "object") return null;
    const personer = lista(k.p, 12).flatMap(person);
    const kund: Kund = {
      ...tomKund, personer, hylla: lista(k.h, 200).flatMap(sko),
      svep: lista(k.s, 500).flatMap((s) => { const [handle, ja] = lista(s, 2); const h = ord(handle); return h ? [{ handle: h, ja: !!ja }] : []; }),
      aktiv: personer.find((p) => p.id === k.a)?.id ?? personer[0]?.id ?? null, stad: ord(k.c),
    };
    return kund.personer.length || kund.hylla.length || kund.svep.length ? kund : null;
  } catch {
    return null;
  }
}
