import { stallInBakgrund } from "./bakgrund";
import { hamtaKorg, hittaKopet } from "./korg";
import { kundforrad, type Kund } from "./kund";
import { uppdateraMorgonen } from "./morgon";
import { uppdateraSkor } from "./skor";
import { hamtaVader } from "./vader";

const MELLANRUM = 60_000;
let senast = 0;

/**
 * Allt som ska vara färskt när appen tas fram. Går inget nät finns det gamla kvar.
 * Telefonen säger till även när man drar ner kontrollcentret eller kommer tillbaka från kameran. Då är det gamla färskt nog.
 */
export async function vakna(nu = Date.now()): Promise<boolean> {
  if (nu - senast < MELLANRUM) return false;
  senast = nu;
  const { stad } = kundforrad.las();
  const [, korgen] = await Promise.all([uppdateraSkor(), hamtaKorg(), stad ? hamtaVader(stad) : null]);
  hittaKopet(korgen);
  await uppdateraMorgonen();
  await stallInBakgrund();
  return true;
}

/** Det enda i kunddatan som morgonens förslag bygger på. Ett svep eller ett nytt fotpass ändrar ingenting där. */
export const rorMorgonen = (forut: Kund, nu: Kund) => forut.hylla !== nu.hylla || forut.stad !== nu.stad || forut.egetVader !== nu.egetVader || forut.avisering !== nu.avisering;
