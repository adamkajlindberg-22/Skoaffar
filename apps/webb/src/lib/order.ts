/** Så länge är köpet nytt: paketet kan vara på väg och kunden kan ångra sig. Fristen är 14 dagar från dagen skorna kom, som vi inte vet, så marginalen är stor. */
const NYTT_KOP = 60;

/** Vad kunden kan göra med en order just nu. */
export function ordersteg(datum: string, status: string, nu = new Date()): { folj: boolean; angra: boolean } {
  const nytt = nu.getTime() - Date.parse(datum) <= NYTT_KOP * 86_400_000;
  return { folj: nytt && (status === "FULFILLED" || status === "PARTIALLY_FULFILLED"), angra: nytt && status !== "RESTOCKED" && status !== "CANCELLED" };
}
