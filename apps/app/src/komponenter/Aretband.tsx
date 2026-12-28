import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { bild, scener } from "@/lib/bilder";
import { idag } from "@/lib/datum";
import { fotoUri } from "@/lib/foto";
import type { Hyllsko } from "@/lib/kund";
import { finnSko } from "@/lib/skor";
import { skoaret, skofoto } from "@/lib/skoaret";
import { skrivTal, t } from "@/lib/texter";
import { Bild } from "./Bild";
import { Knapp } from "./Knapp";
import { SIDA } from "./Skarm";
import { Text } from "./Text";

/** Vägen till Ditt skoår, med paret som har gått mest. Syns när något par har varit ute. */
export function Aretband({ hylla, bredd }: { hylla: readonly Hyllsko[]; bredd: number }) {
  const router = useRouter();
  const ar = skoaret(hylla, idag());
  if (!ar) return null;
  const vara = finnSko(ar.mest.handle);
  const foto = ar.mest.foto ? { uri: fotoUri(ar.mest.foto) } : (vara && bild(skofoto(vara), bredd)) || scener.hyllan;
  return (
    <View style={{ gap: 16, marginHorizontal: -SIDA, paddingVertical: 12 }}>
      <Bild source={foto} style={{ width: bredd, height: bredd * 0.62 }} accessible={false} />
      <View style={stil.ord}>
        <Text sort="mellan">{t("hyllan.aret.rubrik")}</Text>
        <Text>{t("hyllan.aret.ingress", { ganger: skrivTal(ar.ganger) })}</Text>
        <Knapp sort="ram" style={{ alignSelf: "flex-start" }} onPress={() => router.push("/skoaret")}>{t("hyllan.aret.oppna")}</Knapp>
      </View>
    </View>
  );
}

const stil = StyleSheet.create({ ord: { paddingHorizontal: SIDA, gap: 10 } });
