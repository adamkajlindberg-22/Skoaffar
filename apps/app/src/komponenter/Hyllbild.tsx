import { View } from "react-native";
import { bild, scener } from "@/lib/bilder";
import { fotoUri } from "@/lib/foto";
import type { Hyllsko } from "@/lib/kund";
import { finnSko } from "@/lib/skor";
import { sprak } from "@/lib/texter";
import { Bild } from "./Bild";

/** Skon som den står på hyllan: frilagd om den kommer från butiken, annars kundens eget foto. Utan bild står kartongen där. */
export function Hyllbild({ sko, bredd, hojd, hel = false }: { sko: Hyllsko; bredd: number; hojd: number; hel?: boolean }) {
  const ur = finnSko(sko.handle);
  const fri = ur?.bilder.fri ? bild(ur.bilder.fri, bredd) : null;
  const egen = sko.foto ? { uri: fotoUri(sko.foto) } : null;
  const kalla = egen ?? (hel && ur ? bild(ur.bilder.kort, bredd) : fri ?? (ur ? bild(ur.bilder.kort, bredd) : null));
  if (!kalla) return <Bild source={scener.paket} style={{ width: bredd, height: hojd }} accessible={false} />;
  const star = !hel && !egen && fri !== null;
  return (
    <View style={{ width: bredd, height: hojd, paddingHorizontal: star ? bredd * 0.08 : 0 }}>
      <Bild source={kalla} style={{ flex: 1 }} contentFit={star ? "contain" : "cover"} contentPosition={star ? "bottom" : "center"} accessible={hel} accessibilityLabel={ur?.alt[sprak] ?? sko.namn} />
    </View>
  );
}
