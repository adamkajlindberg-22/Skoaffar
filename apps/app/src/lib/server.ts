/** Sajtens adress. Saknas den arbetar appen helt i telefonen, med exempelskorna och utan väder. */
export const adress: string | null = process.env.EXPO_PUBLIC_KARDUA_ADRESS?.replace(/\/+$/, "") || null;

export class Serverfel extends Error {
  constructor(readonly status: number, /** Det servern skrev, till exempel vilket fel det var. */ readonly svar: Record<string, unknown> = {}) {
    super(`Servern svarade ${status}`);
  }
}

/** Ett anrop till sajten som ger upp i stället för att snurra för evigt på dåligt nät. */
export async function hamta<T>(vag: string, init: RequestInit = {}, vanta = 12_000): Promise<T> {
  if (!adress) throw new Serverfel(0);
  const avbryt = new AbortController();
  const klocka = setTimeout(() => avbryt.abort(), vanta);
  try {
    const svar = await fetch(`${adress}${vag}`, { ...init, signal: avbryt.signal });
    if (!svar.ok) throw new Serverfel(svar.status, (await svar.json().catch(() => ({}))) as Record<string, unknown>);
    return (await svar.json()) as T;
  } finally {
    clearTimeout(klocka);
  }
}
