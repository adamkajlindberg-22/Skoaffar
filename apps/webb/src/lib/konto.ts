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

/* Fick hyllan inte plats i webbläsaren är den tom igen efter en omladdning. Då får vi inte ha skrivit upp att skorna fanns här, för det ser ut som att kunden tagit bort dem. Så länge sidan är öppen räcker det att minnas. */
let iMinnet: Bas | null = null;
const basen = () => iMinnet ?? kontoforrad.las().bas;
function skrivBas(bas: Bas, mer: Partial<Kontostatus> = {}) {
  iMinnet = kundforrad.fast() ? null : bas;
  kontoforrad.skriv((k) => ({ ...k, ...mer, ...(iMinnet ? {} : { bas }) }));
}
const vanta = (ms: number) => new Promise((klar) => setTimeout(klar, ms));

async function synka(forsok = 1): Promise<boolean> {
  const svar = await fetch("/api/konto/data", { cache: "no-store" });
  /* Två anrop kan förnya inloggningen samtidigt, och då får det ena nej. Strax efter gäller den nya. */
  if (svar.status === 401 && kontoforrad.las().inloggad && forsok === 1) { await vanta(1200); return synka(2); }
  if (svar.status === 401) { kontoforrad.skriv((k) => ({ ...k, inloggad: false })); return false; }
  if (!svar.ok) return false;
  const { data, version } = (await svar.json()) as { data: Partial<Kund> | null; version: string };
  const iKontot = { ...tomKund, ...(data ?? {}) };
  const ihop = slaIhop(kundforrad.las(), iKontot, basen());
  if (JSON.stringify(ihop) !== JSON.stringify(kundforrad.las())) kundforrad.skriv(ihop);
  /* Nu vet webbläsaren vad kontot har. Det sparas direkt: går kunden vidare innan allt är uppladdat och tar bort något, ska det inte komma tillbaka. */
  skrivBas(basAv(iKontot));
  /* Efter "Radera allt" ska inget tomt konto läggas upp på nytt. */
  if (!data && !ihop.personer.length && !ihop.hylla.length && !ihop.svep.length) return true;
  const sprak = document.documentElement.lang === "en" ? "en" : "sv";
  const spara = await fetch(`/api/konto/data?sprak=${sprak}&version=${encodeURIComponent(version)}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(ihop) });
  /* En annan enhet hann före. Vi hämtar det den sparade och lägger ihop igen. */
  if (spara.status === 409 && forsok < 5) { await vanta(200 * forsok); return synka(forsok + 1); }
  if (!spara.ok) return false;
  skrivBas(basAv(ihop), { sparat: new Date().toISOString() });
  return true;
}

/** Hämtar, slår ihop och sparar. Flera anrop samtidigt blir ett, med ett till efteråt om något hann ändras. */
export function sparaIKontot(): Promise<boolean> {
  if (sparar) { igen = true; return sparar; }
  sparar = synka().catch(() => false).finally(() => {
    sparar = null;
    if (igen) { igen = false; void sparaIKontot(); }
  });
  return sparar;
}

/** Håller kontot uppdaterat medan man är inloggad. */
export function foljKontot(): () => void {
  let id: ReturnType<typeof setTimeout> | undefined;
  let senast = JSON.stringify(kundforrad.las());
  void sparaIKontot().then(() => { senast = JSON.stringify(kundforrad.las()); });
  const sluta = kundforrad.lyssna(() => {
    const nu = JSON.stringify(kundforrad.las());
    if (nu === senast) return;
    senast = nu;
    clearTimeout(id);
    id = setTimeout(() => void sparaIKontot(), 1500);
  });
  return () => { clearTimeout(id); sluta(); };
}
