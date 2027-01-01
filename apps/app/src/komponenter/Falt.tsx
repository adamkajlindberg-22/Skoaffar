import { appsnitt } from "@kardua/design";
import { useState, type Ref } from "react";
import { StyleSheet, TextInput, View, type StyleProp, type TextInputInstance, type TextInputProps, type ViewStyle } from "react-native";
import { t } from "@/lib/texter";
import { useLjus } from "./Ljus";
import { Text } from "./Text";

interface Props extends Omit<TextInputProps, "style"> {
  etikett: string;
  /** Visas bara när den hjälper. En etikett som redan står i rubriken läses bara upp. */
  doldEtikett?: boolean;
  hjalp?: string;
  fel?: string | null;
  enhet?: string;
  style?: StyleProp<ViewStyle>;
  ref?: Ref<TextInputInstance>;
}

export function Falt({ etikett, doldEtikett = false, hjalp, fel, enhet, style, ref, multiline, ...rest }: Props) {
  const ljus = useLjus();
  const [aktiv, sattAktiv] = useState(false);
  return (
    <View style={[stil.falt, style]}>
      {!doldEtikett && <Text sort="stark" importantForAccessibility="no" accessibilityElementsHidden>{etikett}</Text>}
      <View style={[stil.ram, { borderColor: fel ? ljus.fel : aktiv ? ljus.lank : ljus.falt, borderWidth: 2 }]}>
        <TextInput
          ref={ref}
          {...rest}
          multiline={multiline}
          /* Siffertangenterna har ingen egen returknapp. Knappen ovanför dem skulle annars stå på engelska. */
          inputAccessoryViewButtonLabel={t("gemensamt.klar")}
          accessibilityLabel={rest.accessibilityLabel ?? etikett}
          accessibilityHint={fel ?? hjalp}
          aria-invalid={!!fel}
          placeholderTextColor={ljus.tyst}
          selectionColor={ljus.lank}
          onFocus={(e) => { sattAktiv(true); rest.onFocus?.(e); }}
          onBlur={(e) => { sattAktiv(false); rest.onBlur?.(e); }}
          style={[stil.text, { color: ljus.text }, multiline && stil.flera]}
        />
        {enhet && <Text farg="tyst" importantForAccessibility="no">{enhet}</Text>}
      </View>
      {fel ? <Text sort="liten" farg="fel" accessibilityRole="alert" accessibilityLiveRegion="polite">{fel}</Text> : hjalp ? <Text sort="liten" farg="tyst">{hjalp}</Text> : null}
    </View>
  );
}

const stil = StyleSheet.create({
  falt: { gap: 6 },
  ram: { minHeight: 52, borderRadius: 6, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", gap: 8 },
  text: { flex: 1, minWidth: 0, minHeight: 48, paddingVertical: 10, fontFamily: appsnitt.brod, fontSize: 17, outlineWidth: 0, outlineStyle: "none" as "solid" },
  flera: { minHeight: 104, textAlignVertical: "top" },
});
