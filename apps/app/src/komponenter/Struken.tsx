import type { ComponentProps } from "react";
import { StyleSheet, View } from "react-native";
import { useLjus } from "./Ljus";
import { Text } from "./Text";

/** En struken siffra eller ett struket pris, på en rad. Strecket är vårt eget: Android ritade inget alls med textDecorationLine, och då skilde bara färgen. */
export function Struken(egna: ComponentProps<typeof Text>) {
  const ljus = useLjus();
  return (
    <View>
      <Text farg="tyst" {...egna} />
      <View style={[stil.streck, { backgroundColor: ljus.tyst }]} />
    </View>
  );
}

const stil = StyleSheet.create({
  streck: { position: "absolute", left: -2, right: -2, top: "50%", height: 2, pointerEvents: "none" },
});
