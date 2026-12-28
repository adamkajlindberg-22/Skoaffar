import type { Provsvar } from "@kardua/passform";
import { farger, type Ovanform } from "@kardua/design";
import { StyleSheet, View } from "react-native";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";
import { Ogla } from "./Snore";
import { Uppifran } from "./Uppifran";

/** Var man ska känna, som delar av bilden: vänster, topp, bredd, höjd. Samma ställen som på sajten. */
const stallen: Record<keyof Provsvar, readonly [number, number, number, number]> = { tarna: [0.68, 0.12, 0.24, 0.76], bredden: [0.505, 0.01, 0.24, 0.98], vristen: [0.355, 0.14, 0.24, 0.72], halen: [0.005, 0.12, 0.24, 0.76] };

/** Foten i skon i röntgen. Resten skyms, och snöret slår en ögla där man ska känna efter. */
export function Kannbild({ var: stalle, fot, sko, form, storlek, langd }: { var: keyof Provsvar | null; fot: number; sko: number; form: Ovanform; storlek: number; langd: number }) {
  const h = (langd * 140) / 350;
  const [x, y, b, o] = stalle ? stallen[stalle] : [0, 0, 0, 0];
  return (
    <View style={{ width: langd, height: h }}>
      <Uppifran fot={Math.min(fot, sko)} sko={sko} form={form} storlek={storlek} langd={langd} />
      {stalle && (
        <>
          <Svg width={langd} height={h} style={StyleSheet.absoluteFill} pointerEvents="none">
            <Defs>
              <RadialGradient id="skymd" gradientUnits="userSpaceOnUse" cx={(x + b / 2) * langd} cy={h / 2} rx={langd * 0.22} ry={h * 0.72}>
                <Stop offset={0.5} stopColor={farger.natt} stopOpacity={0} />
                <Stop offset={0.85} stopColor={farger.natt} stopOpacity={0.74} />
              </RadialGradient>
            </Defs>
            <Rect width={langd} height={h} fill="url(#skymd)" />
          </Svg>
          <View key={stalle} style={{ position: "absolute", left: x * langd, top: y * h, width: b * langd, height: o * h }}><Ogla slas bredd={b * langd} hojd={o * h} /></View>
        </>
      )}
    </View>
  );
}
