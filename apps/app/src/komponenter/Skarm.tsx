import { StatusBar } from "expo-status-bar";
import { useIsFocused, useNavigation, useScrollToTop } from "expo-router";
import { useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";
import { KeyboardAvoidingView, ScrollView, StyleSheet, View, type StyleProp, type ScrollViewInstance, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { yttersta } from "@/lib/yttersta";
import { useLjus } from "./Ljus";

/** Sidans marginal. Bilder går ut till kanten, text håller sig innanför. */
export const SIDA = 20;

/** Klockan och batteriet högst upp. Flikarna ligger kvar i minnet, så bara den som syns får bestämma. */
export function Statusrad({ ljus }: { ljus: boolean }) {
  const syns = useIsFocused(), nav = useNavigation(), ton = ljus ? "light" : "dark", iphone = process.env.EXPO_OS === "ios";
  /* iPhone frågar skärmen i navigeringen om färgen och bryr sig inte om StatusBar. */
  useLayoutEffect(() => {
    if (iphone && syns) yttersta(nav).setOptions({ statusBarStyle: ton });
  }, [iphone, syns, nav, ton]);
  return syns && !iphone ? <StatusBar style={ton} /> : null;
}

/** Ytan bakom klockan. Utan den krockar text som rullas upp med klockan och batteriet. */
export function Klockyta({ farg }: { farg: string }) {
  return <View style={[stil.klocka, { height: useSafeAreaInsets().top, backgroundColor: farg }]} />;
}

interface Props {
  children: ReactNode;
  /** Ligger kvar längst ner när sidan rullas. */
  fot?: ReactNode;
  /** Ligger kvar överst, ovanpå sidan. */
  over?: ReactNode;
  /** En bild överst går upp under klockan. Då sköter sidan avståndet själv. */
  utanTopp?: boolean;
  /** Sidor utanför flikarna måste själva undvika hemstrecket. */
  utanFlikar?: boolean;
  ljusStatus?: boolean;
  /** Sidan glider upp som ett blad. På iPhone börjar bladet under klockan. */
  blad?: boolean;
  /** Vilket av barnen som stannar överst när resten rullar, till exempel en bild som ändras av valen under den. */
  stannar?: number;
  botten?: "botten" | "yta";
  /** Hur långt sidan är rullad, för sådant som ligger ovanpå. */
  rullad?: (y: number) => void;
  style?: StyleProp<ViewStyle>;
  ref?: RefObject<ScrollViewInstance | null>;
}

export function Skarm({ children, fot, over, utanTopp = false, utanFlikar = false, ljusStatus = false, blad = false, stannar, botten = "botten", rullad, style, ref }: Props) {
  const ljus = useLjus();
  const kant = useSafeAreaInsets();
  const topp = blad && process.env.EXPO_OS === "ios" ? 0 : kant.top;
  const egen = useRef<ScrollViewInstance>(null);
  const rulle = ref ?? egen;
  /* Ett tryck på fliken man redan står i rullar till toppen, som i telefonens egna appar. */
  useScrollToTop(rulle);
  const flyttar = !!fot || process.env.EXPO_OS === "android";
  return (
    /* Ett fält i foten måste lyftas över tangentbordet. iPhone flyttar själv det som går att rulla, Android ingetdera. */
    <KeyboardAvoidingView behavior="padding" enabled={flyttar} style={[stil.full, { backgroundColor: ljus[botten] }]}>
      <Statusrad ljus={ljusStatus} />
      <ScrollView
        ref={rulle}
        onScroll={rullad && ((e) => rullad(e.nativeEvent.contentOffset.y))}
        scrollEventThrottle={rullad ? 32 : undefined}
        /* Det som stannar överst ska ligga under klockan, inte bakom den. */
        style={[stil.full, stannar !== undefined && { marginTop: topp }]}
        stickyHeaderIndices={stannar === undefined ? undefined : [stannar]}
        contentContainerStyle={[{ paddingTop: utanTopp ? 0 : (stannar === undefined ? topp : 0) + 12, paddingBottom: (utanFlikar && !fot ? kant.bottom : 0) + 32, flexGrow: 1 }, style]}
        contentInsetAdjustmentBehavior="never"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        automaticallyAdjustKeyboardInsets={!flyttar}
      >
        {children}
      </ScrollView>
      {!utanTopp && stannar === undefined && topp > 0 && <Klockyta farg={ljus[botten]} />}
      {over}
      {fot && <View style={[stil.fot, { backgroundColor: ljus[botten], borderTopColor: ljus.kant, paddingBottom: (utanFlikar ? kant.bottom : 0) + 12 }]}>{fot}</View>}
    </KeyboardAvoidingView>
  );
}

const stil = StyleSheet.create({
  full: { flex: 1 },
  klocka: { position: "absolute", top: 0, left: 0, right: 0, pointerEvents: "none" },
  fot: { paddingHorizontal: SIDA, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
});
