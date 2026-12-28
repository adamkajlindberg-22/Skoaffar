import { oppetKop } from "@kardua/passform";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { avbokaRetur, bokaRetur, harRetur } from "@/lib/avisering";
import { returtid } from "@/lib/dagens";
import { idag, laggTillDagar, somDatum } from "@/lib/datum";
import { visaDag } from "@/lib/form";
import { kannKlart, kannVal } from "@/lib/kann";
import { andraHyllsko, type Hyllsko } from "@/lib/kund";
import { t } from "@/lib/texter";
import { Knapp } from "./Knapp";
import { Text } from "./Text";

/** Sista dagen att lämna tillbaka skorna. Dagen sägs rakt ut, utan nedräkning, och telefonen påminner bara om kunden ber om det. */
export function Oppetkop({ sko }: { sko: Hyllsko }) {
  const sista = oppetKop(sko, idag());
  const [bokad, sattBokad] = useState(false);
  const [nekad, sattNekad] = useState(false);
  useEffect(() => {
    let kvar = true;
    harRetur(sko.id).then((ja) => { if (kvar) sattBokad(ja); }).catch(() => {});
    return () => { kvar = false; };
  }, [sko.id]);
  if (!sista) return null;

  const boka = async (dag: string) => {
    const ja = await bokaRetur(sko.id, dag, { titel: t("hyllan.kalenderTitel", { namn: sko.namn }), text: t("app.hyllan.paminnText", { dag: visaDag(somDatum(dag)) }) }).catch(() => false);
    sattBokad(ja);
    sattNekad(!ja);
    return ja;
  };
  const tidigare = () => {
    const kom = laggTillDagar(sko.kom!, -1);
    kannVal();
    andraHyllsko(sko.id, () => ({ kom, tillagd: kom }));
    const ny = oppetKop({ ...sko, kom }, idag());
    if (bokad) void (ny ? boka(ny) : avbokaRetur(sko.id).then(() => sattBokad(false)));
  };
  return (
    <View style={stil.ruta} accessibilityLiveRegion="polite">
      <Text sort="stark">{t("hyllan.oppet", { dag: visaDag(somDatum(sista)) })}</Text>
      <Text sort="liten" farg="tyst">{t("hyllan.oppetHjalp", { kom: visaDag(somDatum(sko.kom!)) })}</Text>
      {bokad
        ? <><Text sort="liten">{t("app.hyllan.paminner")}</Text><Knapp sort="text" onPress={() => { avbokaRetur(sko.id).then(() => sattBokad(false)).catch(() => {}); }}>{t("app.hyllan.paminnInte")}</Knapp></>
        : returtid(sista) && <Knapp sort="ram" style={stil.vanster} onPress={() => { void boka(sista).then((ja) => ja && kannKlart()); }}>{t("app.hyllan.paminn")}</Knapp>}
      {nekad && <Text sort="liten">{t("app.hyllan.paminnFel")}</Text>}
      <Knapp sort="text" onPress={tidigare}>{t("app.hyllan.tidigare")}</Knapp>
    </View>
  );
}

const stil = StyleSheet.create({ ruta: { gap: 8 }, vanster: { alignSelf: "flex-start" } });
