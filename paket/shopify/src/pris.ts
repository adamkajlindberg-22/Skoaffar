import type { Pris, Sko } from "./typer";

/**
 * Vad skon kostar, och vad som stryks över bredvid. Sajten och appen räknar här, så att de alltid visar samma sak.
 * Är priset sänkt stryks det lägsta priset de senaste 30 dagarna. Så ska det vara enligt prisinformationslagen, även när det ordinarie priset är högre.
 * Kostar storlekarna olika är det ett från-pris, tills en storlek är vald.
 */
export function prislage(sko: Pick<Sko, "pris" | "lagstaPris30" | "storlekar">, eu?: number | null): { nu: Pris; fran: boolean; fore: Pris | null } {
  const egen = eu ? sko.storlekar.find((s) => s.eu === eu) : undefined;
  const nu = egen?.pris ?? sko.pris;
  return {
    nu,
    fran: !egen && sko.storlekar.some((s) => s.iLager && s.pris && s.pris.belopp > sko.pris.belopp),
    fore: nu === sko.pris ? sko.lagstaPris30 : null,
  };
}
