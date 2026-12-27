import { planeraAviseringar } from "./avisering";
import { egetVader, valjDagens } from "./dagens";
import { parrad, vaderrad, vardrad } from "./dagenstext";
import { idag } from "./datum";
import { kundforrad } from "./kund";
import { visaVeckodag } from "./form";
import { adress } from "./server";
import { t, versal } from "./texter";
import { sparatVader } from "./vader";
import { uppdateraWidget } from "./widget";

/**
 * Räknar om dagens par och skriver det till widgeten och till aviseringen klockan sju.
 * Allt sker i telefonen. Körs när appen öppnas, när hyllan ändras och av bakgrundsjobbet.
 */
export async function uppdateraMorgonen(): Promise<void> {
  const { hylla, stad, egetVader: eget, avisering } = kundforrad.las();
  const dag = idag();
  const vader = (adress ? sparatVader(stad, dag) : null) ?? (eget?.dag === dag ? egetVader(eget.lage) : null);
  const val = vader && hylla.length ? valjDagens(hylla, vader.lage, dag) : null;
  const veckodag = versal(visaVeckodag(new Date()));
  const vila = { dag: t("dagens.titel"), rubrik: t(hylla.length ? "app.widget.oppna" : "app.widget.tom"), rad: "" };
  uppdateraWidget(vader && val ? { dag: veckodag, rubrik: `${vaderrad(vader)} ${parrad(val)}`, rad: vardrad(val) } : vila, vila);
  if (avisering) await planeraAviseringar(vader && val?.sko ? { titel: vaderrad(vader), text: `${parrad(val)} ${vardrad(val)}`.trim() } : null);
}
