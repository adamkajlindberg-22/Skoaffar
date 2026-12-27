import { appsnitt } from "@kardua/design";
import { sifferbredd } from "@kardua/passform";
import type { Sko } from "@kardua/shopify";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ScrollView, StyleSheet, useWindowDimensions, View, type ScrollViewInstance } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { kannVal } from "@/lib/kann";
import { skrivTal, t } from "@/lib/texter";
import { useLjus } from "./Ljus";
import { SIDA } from "./Skarm";
import { Ogla } from "./Snore";
import { Text } from "./Text";
import { Tryck } from "./Tryck";

const snitt = { 80: appsnitt.siffraSmal, 100: appsnitt.siffraNormal, 125: appsnitt.siffraBred } as const;
const RUTA = 66;

interface Props {
  sko: Sko;
  eu: number | null;
  valj: (eu: number) => void;
  /** Storleken som sitter, så att den läses upp även innan den är vald. */
  sitter?: number | null;
  /** En rad som rullar i sidled i stället för flera rader. */
  rad?: boolean;
}

/** Storlekarna. Siffrorna är lika breda som skons läst, och snöret slår en ögla runt den valda. */
export function Storlekar({ sko, eu, valj, sitter = null, rad = false }: Props) {
  const ljus = useLjus();
  const { fontScale, width } = useWindowDimensions();
  const lugnt = useReducedMotion();
  const lista = useRef<ScrollViewInstance>(null);
  /* Storleken som är vald från början har redan sin ögla. Den slås först när kunden väljer själv. */
  const [rord, sattRord] = useState(false);
  const b = Math.round(RUTA * Math.min(Math.max(1, fontScale), 1.8));
  const h = Math.max(62, b * 0.86);
  const plats = sko.storlekar.findIndex((s) => s.eu === eu);
  /* Den valda storleken rullas in mitt på raden, annars kan den ligga utanför skärmen. */
  useEffect(() => {
    if (rad && plats >= 0) lista.current?.scrollTo({ x: Math.max(0, SIDA - 12 + plats * b + b / 2 - width / 2), animated: rord && !lugnt });
  }, [rad, plats, b, width, rord, lugnt]);
  const rutor: ReactNode = sko.storlekar.map((s) => {
    const vald = s.eu === eu;
    const siffra = skrivTal(s.eu);
    return (
      <Tryck
        key={s.eu}
        accessibilityRole="radio"
        accessibilityState={{ checked: vald, disabled: !s.iLager }}
        aria-checked={vald}
        accessibilityLabel={[s.iLager ? siffra : t("passning.slut", { storlek: siffra }), s.eu === sitter && t("app.sko.sitterPaDig")].filter(Boolean).join(", ")}
        onPress={() => { if (!vald) kannVal(); sattRord(true); valj(s.eu); }}
        style={[stil.ruta, { width: b, height: h }]}
      >
        {vald && <Ogla slas={rord} bredd={b} hojd={h} />}
        <Text maxFontSizeMultiplier={1.8} style={[stil.siffra, { fontFamily: snitt[sifferbredd(sko.last ?? "normal")] }, !s.iLager && { color: ljus.tyst, textDecorationLine: "line-through" }]}>{siffra}</Text>
      </Tryck>
    );
  });
  const grupp = { accessibilityRole: "radiogroup", accessibilityLabel: t("app.sko.storleksrad", { namn: sko.namn }) } as const;
  if (!rad) return <View {...grupp} style={stil.flera}>{rutor}</View>;
  return <ScrollView ref={lista} {...grupp} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={stil.enrad}>{rutor}</ScrollView>;
}

const stil = StyleSheet.create({
  flera: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -12, rowGap: 4 },
  enrad: { paddingHorizontal: SIDA - 12 },
  ruta: { alignItems: "center", justifyContent: "center" },
  siffra: { fontSize: 26, lineHeight: 32, textAlign: "center" },
});
