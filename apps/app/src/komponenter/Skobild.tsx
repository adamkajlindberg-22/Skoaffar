import { farger } from "@kardua/design";
import { ENSAM, fokus, vitlage, vittform, type Motiv, type Plats, type Sko, type Vitbild } from "@kardua/shopify";
import type { ImageProps } from "expo-image";
import { View, type StyleProp, type ViewStyle } from "react-native";
import { bild } from "@/lib/bilder";
import { Bild } from "./Bild";
import { DeladBild } from "./DeladBild";

interface Ruta {
  bredd: number;
  hojd?: number;
  /** Var skon ska stå i rutan, för produktbilder. */
  plats?: Plats;
  /** Skon har samma bild på nästa skärm, och den följer med dit. */
  delad?: string;
  /** Vad bilden visar. Utan text läses den inte upp. */
  alt?: string;
  style?: StyleProp<ViewStyle>;
  draggable?: boolean;
  priority?: ImageProps["priority"];
  /** Bilden gick inte att hämta. */
  onError?: () => void;
}

/* Fotona är tagna i dagsljus, så rutan är ljus även i Röntgen och Svep. */
const YTA = farger.skugga;
/* Den vita botten i fotot, så ljus som den blev hos fotografen, och ytan bakom lika mycket ljusare. Då får alla rutor samma färg. */
const botten = (v: Vitbild) => { const g = Math.round(255 / Math.max(1, v.ljus)); return `rgb(${g}, ${g}, ${g})`; };
const bakom = (v: Vitbild) => `rgb(${[1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(YTA.slice(i, i + 2), 16) * Math.max(1, v.ljus)))).join(", ")})`;

/**
 * Ett foto av en sko. Ett miljöfoto fyller rutan, med skon mitt i. En produktbild på vit botten visas hel, lika stor för alla skor.
 * Den multipliceras med rutans yta, så att skon står i rutan och inte på en vit lapp. Kan telefonen inte det blir hela rutan vit.
 */
export function Fotoruta({ vag, vitt, motiv, bredd, hojd = bredd, plats, delad, alt, style, ...rest }: Ruta & { vag: string | null; vitt?: Vitbild | null; motiv?: Motiv }) {
  const las = alt ? { accessible: true, accessibilityLabel: alt } : { accessible: false };
  const mal = { width: bredd, height: hojd };
  if (!vag) return <View style={[mal, { backgroundColor: YTA }, style]} />;
  if (!vitt) {
    const f = motiv && fokus(motiv, bredd / hojd);
    const bilden = { source: bild(vag, bredd), style: mal, ...(f && { contentPosition: { left: `${f.x}%`, top: `${f.y}%` } as const }), ...las, ...rest };
    return <View style={[mal, { backgroundColor: YTA }, style]}>{delad ? <DeladBild handle={delad} {...bilden} /> : <Bild {...bilden} />}</View>;
  }
  const l = vitlage(vitt, bredd / hojd, plats);
  return (
    <View style={[mal, { overflow: "hidden", isolation: "isolate", backgroundColor: bakom(vitt) }, style]}>
      <View style={[mal, { mixBlendMode: "multiply", backgroundColor: botten(vitt), overflow: "hidden" }]}>
        <Bild source={bild(vag, bredd * l.hamta)} contentFit="contain" style={[mal, { transform: [{ translateX: l.x * bredd }, { translateY: l.y * hojd }, { scale: l.skala }] }]} {...las} {...rest} />
      </View>
    </View>
  );
}

/** Skons vanliga foto. */
export const Skobild = ({ sko, ...resten }: Ruta & { sko: Pick<Sko, "bilder"> }) => <Fotoruta vag={sko.bilder.kort} vitt={sko.bilder.vitt} motiv={sko.bilder.motiv?.kort} {...resten} />;

/** Skon ur en produktbild, utan ruta, för hyllan och bänken. Ytan bakom måste vara ljus. */
export function Vitsko({ vag, vitt, bredd, fel }: { vag: string; vitt: Vitbild; bredd: number; fel?: () => void }) {
  const form = vittform(vitt), mal = { width: bredd, height: bredd / form }, l = vitlage(vitt, form, ENSAM);
  return (
    <View style={[mal, { overflow: "hidden", mixBlendMode: "multiply" }]}>
      <Bild source={bild(vag, bredd * l.hamta)} contentFit="contain" style={[mal, { transform: [{ translateX: l.x * mal.width }, { translateY: l.y * mal.height }, { scale: l.skala }] }]} accessible={false} onError={fel} />
    </View>
  );
}
