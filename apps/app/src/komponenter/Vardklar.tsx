import { behover } from "@kardua/passform";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { idag } from "@/lib/datum";
import { kannKlart } from "@/lib/kann";
import { andraHyllsko, useHylla, type Hyllsko } from "@/lib/kund";
import { t } from "@/lib/texter";
import { borjaOm, raknasSomVard, type Syssla, type Vardmaterial } from "@/lib/vard";
import { Knapp } from "./Knapp";
import { Rosett } from "./Snore";
import { Text } from "./Text";

interface Props { sko: Hyllsko | null; material: Vardmaterial; syssla: Syssla; byt: (s: Syssla) => void }

/** Alla tre stegen är gjorda. Skötseln noteras på skon, så att hyllan vet när det är dags nästa gång. */
export function Vardklar({ sko, material, syssla, byt }: Props) {
  const router = useRouter();
  const hylla = useHylla();
  /* Det som stod förut, om man tryckte på fel skor. */
  const [noterad, sattNoterad] = useState<{ id: string; namn: string; forut: string | null } | null>(null);
  const dag = idag();

  /* Lämnar man sidan när det är noterat börjar guiden om nästa gång. */
  const fardig = useRef(false);
  useEffect(() => { fardig.current = noterad !== null; }, [noterad]);
  useEffect(() => () => { if (fardig.current) borjaOm(); }, []);

  if (noterad) {
    return (
      <View style={{ gap: 14 }}>
        <Rosett />
        <Text sort="mellan" accessibilityLiveRegion="polite">{t("app.vard.noterad", { namn: noterad.namn })}</Text>
        <Knapp onPress={() => router.dismissTo("/hyllan")}>{t("skovard.tillHyllan")}</Knapp>
        <Knapp sort="text" onPress={() => { andraHyllsko(noterad.id, () => ({ vardad: noterad.forut })); sattNoterad(null); }}>{t("app.vard.angra")}</Knapp>
      </View>
    );
  }
  if (syssla === "skolj") return <View style={{ gap: 14 }}><Text sort="mellan" accessibilityLiveRegion="polite">{t("skovard.renaGummi")}</Text><Knapp sort="ram" onPress={() => { borjaOm(); router.dismissTo("/hyllan"); }}>{t("skovard.tillHyllan")}</Knapp></View>;
  if (syssla === "rengoring") return <Vidare text={t("app.vard.rena")} visa={() => { borjaOm(); byt("impregnering"); }} />;
  const vantar = sko && behover(sko, dag);
  if (sko && vantar && !raknasSomVard(syssla, vantar)) return <Vidare text={t("app.vard.kvar", { vad: t(`skovard.syssla.${vantar}`).toLowerCase() })} visa={() => { borjaOm(); byt(vantar); }} />;

  const skor = sko ? [sko] : hylla.filter((s) => !s.paVag && raknasSomVard(syssla, behover(s, dag))).sort((a, b) => Number(b.material === material) - Number(a.material === material));
  const notera = (s: Hyllsko) => {
    sattNoterad({ id: s.id, namn: s.namn, forut: s.vardad });
    andraHyllsko(s.id, () => ({ vardad: dag }));
    kannKlart();
  };
  return (
    <View style={{ gap: 14 }}>
      {skor.length ? (
        <>
          {!sko && <Text sort="mellan" accessibilityLiveRegion="polite">{t("skovard.fardig")}</Text>}
          <Text>{t("skovard.fardigText")}</Text>
          {skor.map((s) => <Knapp key={s.id} sort={sko ? "huvud" : "ram"} onPress={() => notera(s)}>{sko ? t("app.vard.notera", { namn: s.namn }) : s.namn}</Knapp>)}
        </>
      ) : (
        <>
          <Text>{t("skovard.ingaHyllan")}</Text>
          <Knapp onPress={() => router.push("/hyllan/lagg-till")}>{t("hyllan.laggTill")}</Knapp>
        </>
      )}
      <Knapp sort="text" onPress={borjaOm}>{t("skovard.borjaOm")}</Knapp>
    </View>
  );
}

function Vidare({ text, visa }: { text: string; visa: () => void }) {
  return <View style={{ gap: 14 }}><Text sort="stark" accessibilityLiveRegion="polite">{text}</Text><Knapp onPress={visa}>{t("app.vard.nasta")}</Knapp></View>;
}
