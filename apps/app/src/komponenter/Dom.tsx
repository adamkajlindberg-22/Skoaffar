import { langstaFoten, type Fotpar } from "@kardua/passform";
import type { Sko, Storlek } from "@kardua/shopify";
import { View } from "react-native";
import { basta, doma, domaBredd, slutsaldFor } from "@/lib/passa";
import { skrivTal, t } from "@/lib/texter";
import { Text } from "./Text";

export function luftrad(luft: number, sida: "vanster" | "hoger" | "lika"): string {
  if (luft < 0) return t("passning.ingenLuft", { mm: -luft });
  return t(sida === "hoger" ? "passning.luftHoger" : sida === "vanster" ? "passning.luftVanster" : "passning.luftLika", { mm: luft });
}

/** Domen i text. Den säger allt som bilden visar, så ingen behöver kunna se bilden. */
export function Domtext({ sko, storlek, par, exempel }: { sko: Sko; storlek: Storlek; par: Fotpar; exempel: boolean }) {
  if (!storlek.matt) return <Text sort="stark" accessibilityLiveRegion="polite">{t("produkt.saknasMatt")}</Text>;
  const dom = doma(sko, storlek, par);
  /* Är skon smal står det redan i domen. */
  const bredd = dom.passning === "smal" ? null : domaBredd(sko, storlek.matt, par);
  const slut = exempel ? null : slutsaldFor(sko, par);
  const forslag = basta(sko, par);
  const kalla = { uppmatt: "passning.uppmatt", tabell: "passning.tabell", leverantor: "passning.leverantor", raknad: "passning.raknad" } as const;
  return (
    <View style={{ gap: 6 }}>
      <Text sort="stark" accessibilityLiveRegion="polite">{exempel ? `${t("passning.paExempel", { mm: langstaFoten(par).fot.langd })} ` : ""}{t(`passning.${dom.passning}`, { storlek: skrivTal(storlek.eu) })}. {luftrad(dom.luft, exempel ? "lika" : dom.sida)}</Text>
      {bredd && !exempel && <Text>{t(`passning.bredd_${bredd}`)}</Text>}
      {slut && slut.eu !== storlek.eu && <Text>{t("passning.slutBast", { storlek: skrivTal(slut.eu) })}</Text>}
      {forslag?.alternativ && forslag.storlek.eu === storlek.eu && <Text>{t("passning.tvaStorlekar", { a: skrivTal(forslag.storlek.eu), b: skrivTal(forslag.alternativ.eu) })}</Text>}
      <Text sort="liten" farg="tyst">{t(kalla[storlek.matt.kalla])}.</Text>
    </View>
  );
}
