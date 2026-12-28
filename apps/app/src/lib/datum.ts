/** ÅÅÅÅ-MM-DD i telefonens egen tid. */
export const idag = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** De senaste dagarna, äldst först och i dag sist. Mitt på dagen, så att sommartiden aldrig hoppar över en. */
export const senasteDagar = (antal: number, nu = new Date()): string[] =>
  Array.from({ length: antal }, (_, i) => idag(new Date(nu.getFullYear(), nu.getMonth(), nu.getDate() - (antal - 1 - i), 12)));
/** Så många dagar senare, eller tidigare med minus. */
export const laggTillDagar = (dag: string, antal: number): string => { const d = somDatum(dag); d.setDate(d.getDate() + antal); return idag(d); };
/** Åt andra hållet: datumet mitt på dagen i telefonens tid. */
export const somDatum = (dag: string) => new Date(`${dag}T12:00:00`);
