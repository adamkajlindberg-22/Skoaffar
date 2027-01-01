import { appsnitt } from "@kardua/design";
import { StyleSheet, Text as Bas, type TextProps } from "react-native";
import { useLjus, type Roller } from "./Ljus";

export type Textsort = "hero" | "rubrik" | "mellan" | "ingress" | "brod" | "stark" | "knapp" | "liten";

/* Rubrikerna är redan stora och får växa lite mindre. Brödtexten får växa så mycket kunden vill. */
const tak: Partial<Record<Textsort, number>> = { hero: 1.35, rubrik: 1.5, mellan: 1.7 };

interface Props extends TextProps {
  sort?: Textsort;
  farg?: keyof Roller;
}

export function Text({ sort = "brod", farg = "text", style, ...rest }: Props) {
  const ljus = useLjus();
  const rubrik = sort === "hero" || sort === "rubrik" || sort === "mellan";
  return <Bas accessibilityRole={rubrik ? "header" : undefined} maxFontSizeMultiplier={tak[sort]} {...rest} style={[utanfor, snitt[sort], { color: ljus[farg] }, style]} />;
}

/* Rubrikerna har tätare rader än typsnittets egna mått. Android skär då av nederdelen på g, p och y och ringen på Å, om texten inte får rita utanför sin ruta. */
const utanfor = process.env.EXPO_OS === "android" ? ({ overflow: "visible" } as const) : null;

const snitt = StyleSheet.create({
  hero: { fontFamily: appsnitt.hero, fontSize: 50, lineHeight: 51, letterSpacing: -1 },
  rubrik: { fontFamily: appsnitt.rubrik, fontSize: 36, lineHeight: 39, letterSpacing: -0.5 },
  mellan: { fontFamily: appsnitt.rubrik, fontSize: 24, lineHeight: 28, letterSpacing: -0.2 },
  ingress: { fontFamily: appsnitt.brod, fontSize: 19, lineHeight: 27 },
  brod: { fontFamily: appsnitt.brod, fontSize: 17, lineHeight: 25 },
  stark: { fontFamily: appsnitt.stark, fontSize: 17, lineHeight: 23 },
  knapp: { fontFamily: appsnitt.knapp, fontSize: 16, lineHeight: 20 },
  liten: { fontFamily: appsnitt.brod, fontSize: 15, lineHeight: 21 },
});
