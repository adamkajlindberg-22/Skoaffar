import type { Sko } from "@kardua/shopify";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ScrollView, StyleSheet, useWindowDimensions, View, type ImageSourcePropType, type ViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { bild, scener } from "@/lib/bilder";
import { delaYta, kanDela } from "@/lib/dela";
import { taFoto, valjFoto, type Valtfoto } from "@/lib/foto";
import { kannVal } from "@/lib/kann";
import { EGET, fotoyta, platser, platsnamn, type Plats } from "@/lib/stall";
import { t } from "@/lib/texter";
import { Knapp } from "./Knapp";
import { useLjus } from "./Ljus";
import { Sedan } from "./Sedan";
import { SIDA, Statusrad } from "./Skarm";
import { Skovaljare } from "./Skovaljare";
import { Stallyta, useSkolage } from "./Stallyta";
import { Text } from "./Text";
import { Val } from "./Val";

export const friSko = (s: Sko) => (s.bilder.fri ? (bild(s.bilder.fri) as ImageSourcePropType | null) : null);

interface Props {
  /** Skor som finns friställda. Aldrig tom. */
  skor: readonly Sko[];
  vald: string | undefined;
  valj: (handle: string) => void;
  children?: ReactNode;
}

/** Ställ skon i ett eget foto, eller på en av våra platser. Bilden ligger still medan reglagen under går att rulla. */
export function Stall({ skor, vald, valj, children }: Props) {
  const router = useRouter();
  const ljus = useLjus();
  const kant = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [foto, sattFoto] = useState<Valtfoto | null>(null);
  const [plats, sattPlats] = useState<Plats | "ditt">("kullersten");
  const [fel, sattFel] = useState<string | null>(null);
  const [delbar, sattDelbar] = useState(false);
  const [jobbar, sattJobbar] = useState(false);
  const yta = useRef<ViewInstance>(null);
  const sko = skor.find((s) => s.handle === vald) ?? skor[0]!;
  const eget = plats === "ditt" ? foto : null;
  /* Husen bakom kullerstenen är mörka, så där är klockan vit. */
  const scen = plats === "ditt" ? "kullersten" : plats;
  const start = plats === "ditt" ? EGET : platser[plats];
  const lage = useSkolage(start);
  const matt = fotoyta(eget, width, height * 0.5);

  useEffect(() => { kanDela().then(sattDelbar, () => {}); }, []);

  const visa = (p: Plats | "ditt") => {
    kannVal();
    sattPlats(p);
    lage.borja(p === "ditt" ? EGET : platser[p]);
  };
  const ta = async (hur: () => Promise<Valtfoto | null | "nekad">) => {
    const nytt = await hur().catch(() => "trasig" as const);
    if (nytt === "nekad" || nytt === "trasig") return sattFel(t(nytt === "nekad" ? "app.studion.nekad" : "studion.stall.fotofel"));
    if (!nytt) return;
    sattFel(null);
    sattFoto(nytt);
    visa("ditt");
  };
  const dela = async () => {
    sattJobbar(true);
    sattFel(null);
    await delaYta(yta, `kardua-${sko.handle}`).catch(() => sattFel(t("app.stall.delaFel")));
    sattJobbar(false);
  };

  return (
    <View style={[stil.full, { backgroundColor: ljus.botten }]}>
      <Statusrad ljus={!eget && scen === "kullersten"} />
      <View style={[stil.scen, { backgroundColor: ljus.yta, paddingTop: eget ? kant.top : 0 }]}>
        <Stallyta ref={yta} bakgrund={eget ? { uri: eget.uri } : scener[scen]} sko={sko} skobild={friSko(sko)!} {...matt} lage={lage} />
      </View>
      <ScrollView style={stil.full} contentContainerStyle={stil.under}>
        <Skovaljare skor={skor} vald={sko.handle} valj={valj} />
        <View style={stil.del}>
          {children}
          {!eget && <Text sort="mellan">{t("app.stall.rubrik")}</Text>}
          {eget && delbar ? <Knapp av={jobbar} onPress={() => void dela()}>{t(jobbar ? "studion.stall.sparar" : "app.stall.dela")}</Knapp> : null}
          <View style={stil.rad}>
            <Knapp style={stil.vaxer} sort={eget ? "ram" : "huvud"} onPress={() => void ta(valjFoto)}>{t(foto ? "studion.stall.bytDitt" : "app.studion.valjFoto")}</Knapp>
            <Knapp style={stil.vaxer} sort="ram" onPress={() => void ta(taFoto)}>{t("app.studion.taFoto")}</Knapp>
          </View>
          {fel && <Text farg="fel" accessibilityRole="alert">{fel}</Text>}
          <Text>{t("studion.stall.dra")}</Text>
          <Text sort="liten" farg="tyst">{t("app.stall.stannar")}</Text>

          <View style={stil.grupp}>
            <Text sort="stark">{t("studion.stall.var")}</Text>
            <Val
              etikett={t("studion.stall.var")}
              val={[...(foto ? [["ditt", t("studion.stall.ditt")] as const] : []), ...platsnamn.map((p) => [p, t(`studion.stall.plats.${p}`)] as const)]}
              valda={[plats]}
              valj={visa}
            />
          </View>
          <View style={stil.grupp}>
            <Text sort="stark">{t("app.stall.andra")}</Text>
            <View style={stil.rad} accessibilityRole="toolbar" accessibilityLabel={t("app.stall.andra")}>
              <Knapp sort="ram" style={stil.smal} onPress={() => lage.vaxla(1 / 1.12)}>{t("app.stall.mindre")}</Knapp>
              <Knapp sort="ram" style={stil.smal} onPress={() => lage.vaxla(1.12)}>{t("app.stall.storre")}</Knapp>
              <Knapp sort="ram" style={stil.smal} onPress={lage.vand}>{t("app.stall.vand")}</Knapp>
              <Knapp sort="ram" style={stil.smal} onPress={() => lage.vrida(-5)}>{t("app.stall.vridV")}</Knapp>
              <Knapp sort="ram" style={stil.smal} onPress={() => lage.vrida(5)}>{t("app.stall.vridH")}</Knapp>
            </View>
            <Knapp sort="text" onPress={() => lage.tillbaka(start)}>{t("studion.stall.stallRatt")}</Knapp>
          </View>
          <Knapp sort="text" lank onPress={() => router.push({ pathname: "/sko/[handle]", params: { handle: sko.handle } })}>{t("studion.stall.tillSkon", { sko: sko.namn })}</Knapp>
          {sko.exempel && <Text sort="liten" farg="tyst">{t("gemensamt.exempel")}</Text>}
        </View>
        <Sedan fran="studion" utanFoto />
      </ScrollView>
    </View>
  );
}

const stil = StyleSheet.create({
  full: { flex: 1 },
  scen: { alignItems: "center" },
  under: { paddingBottom: 32 },
  del: { paddingHorizontal: SIDA, gap: 16 },
  grupp: { gap: 10 },
  rad: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  smal: { paddingHorizontal: 14 },
  vaxer: { flexGrow: 1 },
});
