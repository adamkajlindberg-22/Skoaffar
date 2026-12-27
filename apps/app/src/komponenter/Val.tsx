import { StyleSheet, View } from "react-native";
import { useLjus } from "./Ljus";
import { Text } from "./Text";
import { Tryck } from "./Tryck";

interface Props<T extends string> {
  etikett: string;
  val: readonly (readonly [T, string])[];
  valda: readonly T[];
  valj: (v: T) => void;
  /** Flera svar kan vara rätt samtidigt. */
  flera?: boolean;
}

/** Några få svar att välja mellan. Det valda är fyllt, så att det syns även utan färgseende. */
export function Val<T extends string>({ etikett, val, valda, valj, flera = false }: Props<T>) {
  const ljus = useLjus();
  return (
    <View style={stil.rad} accessibilityRole={flera ? undefined : "radiogroup"} accessibilityLabel={etikett}>
      {val.map(([v, text]) => {
        const vald = valda.includes(v);
        return (
          <Tryck key={v} accessibilityRole={flera ? "checkbox" : "radio"} accessibilityState={{ checked: vald }} aria-checked={vald} onPress={() => valj(v)} style={[stil.val, { borderColor: vald ? ljus.text : ljus.falt, backgroundColor: vald ? ljus.text : "transparent" }]}>
            <Text sort="knapp" style={vald && { color: ljus.botten }}>{text}</Text>
          </Tryck>
        );
      })}
    </View>
  );
}

const stil = StyleSheet.create({
  rad: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  val: { minHeight: 48, justifyContent: "center", paddingHorizontal: 16, paddingVertical: 8, borderWidth: 2, borderRadius: 6 },
});
