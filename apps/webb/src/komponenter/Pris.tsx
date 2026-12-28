import type { Sko } from "@kardua/shopify";
import { useLocale, useTranslations } from "next-intl";
import { visaPris } from "@/lib/form";

/**
 * Skons pris. Är det sänkt stryks det lägsta priset de senaste 30 dagarna över. Så ska det vara enligt prisinformationslagen, även när det ordinarie priset är högre.
 * Kostar storlekarna olika står det "från", tills en storlek är vald.
 */
export function Pris({ sko, eu }: { sko: Pick<Sko, "pris" | "lagstaPris30" | "storlekar">; eu?: number | null }) {
  const t = useTranslations("pris");
  const sprak = useLocale();
  const egen = eu ? sko.storlekar.find((s) => s.eu === eu) : undefined;
  const nu = egen?.pris ?? sko.pris;
  const fran = !egen && sko.storlekar.some((s) => s.iLager && s.pris && s.pris.belopp > sko.pris.belopp);
  const fore = nu === sko.pris ? sko.lagstaPris30 : null;
  return <>{fore && <><s><span className="dold">{t("forut")} </span>{visaPris(fore, sprak)}</s> <span className="dold">{t("nu")} </span></>}{fran ? t("fran", { pris: visaPris(nu, sprak) }) : visaPris(nu, sprak)}</>;
}
