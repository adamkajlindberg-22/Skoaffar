/** Påskdagen, räknad med Gauss formel för den gregorianska kalendern. */
function pask(ar: number): Date {
  const a = ar % 19, b = Math.floor(ar / 100), c = ar % 100, d = Math.floor(b / 4), e = b % 4;
  const h = (19 * a + b - d - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * e + 2 * Math.floor(c / 4) - h - (c % 4)) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return new Date(ar, Math.floor(n / 31) - 1, (n % 31) + 1);
}

/** Röda dagar, och de aftnar då bud och lager i Sverige brukar ha stängt. */
export function helgdag(d: Date): boolean {
  const dag = `${d.getMonth() + 1}-${d.getDate()}`;
  if (["1-1", "1-6", "5-1", "6-6", "12-24", "12-25", "12-26", "12-31"].includes(dag)) return true;
  const fran = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() - pask(d.getFullYear()).getTime()) / 864e5);
  /* Långfredagen, annandag påsk och Kristi himmelsfärd. Midsommarafton är fredagen mellan den 19 och 25 juni. */
  return [-2, 1, 39].includes(fran) || (d.getMonth() === 5 && d.getDay() === 5 && d.getDate() >= 19 && d.getDate() <= 25);
}

/** Leveransdagen räknas i arbetsdagar från i dag. Beställning efter 14 går i väg nästa dag. */
export function leveransdag(dagar: number, nu = new Date()): Date {
  const d = new Date(nu);
  let kvar = dagar + (d.getHours() >= 14 ? 1 : 0);
  while (kvar > 0) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6 && !helgdag(d)) kvar--;
  }
  return d;
}

/** Leverantörers namn kan vara en hel mening. I rubriker, meningar och på knappar räcker början. */
export function kortnamn(namn: string, langst = 26): string {
  if (namn.length <= langst) return namn;
  const bit = namn.slice(0, langst - 1), slut = namn[langst - 1] === " " ? bit.length : bit.lastIndexOf(" ");
  return `${(slut > langst / 2 ? bit.slice(0, slut) : bit).replace(/[\s,;:/&+-]+$/, "")}…`;
}
