import { prislage, type Sko } from "@kardua/shopify";
import { useLocale, useTranslations } from "next-intl";
import { visaPris } from "@/lib/form";

/** Skons pris. Vad som stryks och när det står "från" avgörs i prislage, som appen också använder. */
export function Pris({ sko, eu }: { sko: Pick<Sko, "pris" | "lagstaPris30" | "storlekar">; eu?: number | null }) {
  const t = useTranslations("pris");
  const sprak = useLocale();
  const { nu, fran, fore } = prislage(sko, eu);
  return <>{fore && <><s><span className="dold">{t("forut")} </span>{visaPris(fore, sprak)}</s> <span className="dold">{t("nu")} </span></>}{fran ? t("fran", { pris: visaPris(nu, sprak) }) : visaPris(nu, sprak)}</>;
}
