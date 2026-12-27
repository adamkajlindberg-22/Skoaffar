import { mattband, ovanifran } from "@kardua/design";
import { View } from "react-native";
import Svg, { Circle, G, Line, Path, Rect } from "react-native-svg";
import { t } from "@/lib/texter";
import { useLjus } from "./Ljus";

/* Fotens bredaste del i bilden: lederna bakom stortån och lilltån. */
const [TVARS, UPPE, NERE] = [268, 75, 171];

/** Hälen mot väggen, ett streck framför tån och snöret som måttband. Med tvars syns också var bredden mäts. */
export function Mattbild({ bredd, tvars = false }: { bredd: number; tvars?: boolean }) {
  const ljus = useLjus();
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={tvars ? `${t("app.fotpass.gorSa")} ${t("app.fotpass.gorBredd")}` : t("app.fotpass.gorSa")}>
      <Svg width={bredd} height={(bredd * 252) / 390} viewBox="0 40 390 252">
        <Rect x={0} y={40} width={58} height={252} fill={ljus.yta} />
        <G transform="translate(58 124) scale(1.115)"><Path d={ovanifran.fot} fill={ljus.kant} /></G>
        <Line x1={58} y1={40} x2={58} y2={292} stroke={ljus.text} strokeWidth={2} />
        <Line x1={355} y1={62} x2={355} y2={252} stroke={ljus.text} strokeWidth={2} strokeDasharray="3 6" />
        {tvars && (
          <G stroke={ljus.text} strokeWidth={2.4}>
            <Line x1={TVARS} y1={UPPE} x2={TVARS} y2={NERE} />
            <Line x1={TVARS - 8} y1={UPPE} x2={TVARS + 8} y2={UPPE} />
            <Line x1={TVARS - 8} y1={NERE} x2={TVARS + 8} y2={NERE} />
          </G>
        )}
        <Path d={mattband} fill="none" stroke={ljus.snore} strokeWidth={8} strokeLinecap="round" />
        {/* Måttbandets streck, ett för varje centimeter ungefär. */}
        {Array.from({ length: 9 }, (_, i) => <Line key={i} x1={88 + i * 28} y1={231} x2={88 + i * 28} y2={241} stroke={ljus.botten} strokeWidth={2.4} />)}
        <Circle cx={58} cy={236} r={7} fill={ljus.botten} stroke={ljus.snore} strokeWidth={4} />
      </Svg>
    </View>
  );
}
