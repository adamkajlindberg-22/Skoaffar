"use client";

import { kundforrad, tomKund, type Kund } from "./kund";
import { skapaForrad, useForrad } from "./lager";
import { basAv, slaIhop, tomBas, type Bas } from "./slaihop";

interface Kontostatus { inloggad: boolean; sparat: string | null; bas: Bas }
/** Om den här webbläsaren är inloggad. Själva inloggningen ligger i en kaka som sidan inte kan läsa. */
export const kontoforrad = skapaForrad<Kontostatus>("konto.v1", { inloggad: false, sparat: null, bas: tomBas });
export const useKonto = () => useForrad(kontoforrad);
export const useInloggad = () => useForrad(kontoforrad).inloggad;

let sparar: Promise<boolean> | null = null;
let igen = false;
/** Hur många gånger i rad det har gått fel, och klockan för nästa försök. */
let felIRad = 0;
let nasta: ReturnType<typeof setTimeout> | undefined;
let foljare = 0;

/* Fick hyllan inte plats i webbläsaren är den tom igen efter en omladdning. Då får vi inte ha skrivit upp att skorna fanns här, för det ser ut som att kunden tagit bort dem. Så länge sidan är öppen räcker det att minnas. */
let iMinnet: Bas | null = null;
const basen = () => iMinnet ?? kontoforrad.las().bas;
function skrivBas(bas: Bas, mer: Partial<Kontostatus> = {}) {
  iMinnet = kundforrad.fast() ? null : bas;
  kontoforrad.skriv((k) => ({ ...k, ...mer, ...(iMinnet ? {} : { bas }) }));
}
const vanta = (ms: number) => new Promise((klar) => setTimeout(klar, ms));

/** Ett anrop som aldrig svarar får inte hindra nästa. Svaret läses innan klockan stannar, för även det kan fastna. */
async function anropa<T>(vag: string, ms: number, val: RequestInit = {}): Promise<{ status: number; ok: boolean; kropp: T | null }> {
  const stopp = new AbortController(), klocka = setTimeout(() => stopp.abort(), ms);
  try {
    const svar = await fetch(vag, { ...val, cache: "no-store", signal: stopp.signal });
    return { status: svar.status, ok: svar.ok, kropp: svar.ok ? ((await svar.json()) as T) : null };
  } finally { clearTimeout(klocka); }
}

/* Databasen ordnar fälten på sitt eget sätt, och utelämnar det som saknas. */
const ordnat = (v: unknown): unknown => Array.isArray(v) ? v.map(ordnat) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).filter(([, x]) => x !== null && x !== undefined).sort(([x], [y]) => (x < y ? -1 : 1)).map(([k, x]) => [k, ordnat(x)])) : v;
const sammaSom = (a: Kund, b: Kund) => JSON.stringify(ordnat(a)) === JSON.stringify(ordnat(b));

type Utfall = "sparat" | "utloggad" | /** Går att försöka igen: nätet eller servern svarade inte. */ "fel" | /** Servern tar inte emot det här, hur många gånger vi än försöker. */ "nej";

async function synka(forsok = 1): Promise<Utfall> {
  const svar = await anropa<{ data: Partial<Kund> | null; version: string }>("/api/konto/data", 60_000);
  /* Två anrop kan förnya inloggningen samtidigt, och då får det ena nej. Strax efter gäller den nya. */
  if (svar.status === 401 && kontoforrad.las().inloggad && forsok === 1) { await vanta(1200); return synka(2); }
  if (svar.status === 401) { kontoforrad.skriv((k) => ({ ...k, inloggad: false })); return "utloggad"; }
  if (!svar.kropp) return "fel";
  const { data, version } = svar.kropp;
  const iKontot = { ...tomKund, ...(data ?? {}) };
  const ihop = slaIhop(kundforrad.las(), iKontot, basen());
  if (JSON.stringify(ihop) !== JSON.stringify(kundforrad.las())) kundforrad.skriv(ihop);
  /* Nu vet webbläsaren vad kontot har. Det sparas direkt: går kunden vidare innan allt är uppladdat och tar bort något, ska det inte komma tillbaka. */
  skrivBas(basAv(iKontot));
  /* Efter "Radera allt" ska inget tomt konto läggas upp på nytt. */
  if (!data && !ihop.personer.length && !ihop.hylla.length && !ihop.svep.length) return "sparat";
  /* Har inget ändrats behöver hyllan med alla foton inte laddas upp igen. */
  if (data && sammaSom(ihop, iKontot)) { skrivBas(basAv(ihop), { sparat: new Date().toISOString() }); return "sparat"; }
  const sprak = document.documentElement.lang === "en" ? "en" : "sv";
  const spara = await anropa(`/api/konto/data?sprak=${sprak}&version=${encodeURIComponent(version)}`, 120_000, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(ihop) });
  /* En annan enhet hann före. Vi hämtar det den sparade och lägger ihop igen. */
  if (spara.status === 409 && forsok < 5) { await vanta(200 * forsok); return synka(forsok + 1); }
  if (!spara.ok) return spara.status >= 400 && spara.status < 500 && ![401, 408, 409, 429].includes(spara.status) ? "nej" : "fel";
  skrivBas(basAv(ihop), { sparat: new Date().toISOString() });
  return "sparat";
}

/** Hämtar, slår ihop och sparar. Flera anrop samtidigt blir ett, med ett till efteråt om något hann ändras. */
export function sparaIKontot(): Promise<boolean> {
  if (sparar) { igen = true; return sparar; }
  clearTimeout(nasta);
  sparar = synka().catch((): Utfall => "fel").then((utfall) => {
    sparar = null;
    felIRad = utfall === "fel" ? felIRad + 1 : 0;
    if (igen) { igen = false; void sparaIKontot(); }
    /* Nätet försvann, till exempel i en tunnel. Det kunden ändrade ligger kvar här och ska fram till kontot ändå. */
    else if (felIRad && foljare) nasta = setTimeout(() => void sparaIKontot(), [4, 15, 60, 300][Math.min(felIRad, 4) - 1]! * 1000);
    return utfall === "sparat";
  });
  return sparar;
}

/** Håller kontot uppdaterat medan man är inloggad. */
export function foljKontot(): () => void {
  let id: ReturnType<typeof setTimeout> | undefined;
  let senast = JSON.stringify(kundforrad.las());
  foljare++;
  void sparaIKontot().then(() => { senast = JSON.stringify(kundforrad.las()); });
  const nu = () => { clearTimeout(id); id = undefined; void sparaIKontot(); };
  const sluta = kundforrad.lyssna(() => {
    const text = JSON.stringify(kundforrad.las());
    if (text === senast) return;
    senast = text;
    clearTimeout(id);
    id = setTimeout(nu, 1500);
  });
  /* Den som låser telefonen direkt efter en ändring ska också få den sparad. */
  const gomd = () => { if (document.visibilityState === "hidden" ? id !== undefined : felIRad > 0) nu(); };
  const natet = () => { if (felIRad > 0) nu(); };
  document.addEventListener("visibilitychange", gomd);
  window.addEventListener("online", natet);
  return () => { clearTimeout(id); sluta(); document.removeEventListener("visibilitychange", gomd); window.removeEventListener("online", natet); if (!--foljare) clearTimeout(nasta); };
}
