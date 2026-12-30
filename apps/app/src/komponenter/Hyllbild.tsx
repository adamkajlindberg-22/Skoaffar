import { View } from "react-native";
import { bild, scener } from "@/lib/bilder";
import { KARTONG, useHyllfoto } from "@/lib/hyllfoto";
import type { Hyllsko } from "@/lib/kund";
import { finnSko } from "@/lib/skor";
import { sprak } from "@/lib/texter";
import { Bild } from "./Bild";
import { Fotoruta } from "./Skobild";

/** Skon som den står på hyllan: frilagd om den kommer från butiken, annars kundens eget foto. Utan bild står kartongen där. */
export function Hyllbild({ sko, bredd, hojd, hel = false }: { sko: Hyllsko; bredd: number; hojd: number; hel?: boolean }) {
  const ur = finnSko(sko.handle);
  const { foto: hittat, fel } = useHyllfoto(sko, bredd), foto = hittat!;
  const alt = hel ? (ur?.alt[sprak] ?? sko.namn) : undefined;
  /* Stort visas skon i sin miljö, så länge den finns i butiken. */
  if (hel && ur && !sko.foto) return <Fotoruta vag={ur.bilder.kort} vitt={ur.bilder.vitt} motiv={ur.bilder.motiv?.kort} bredd={bredd} hojd={hojd} alt={alt} />;
  if (foto.sort === "vitt") return <Fotoruta vag={foto.vag} vitt={foto.vitt} bredd={bredd} hojd={hojd} alt={alt} onError={fel} />;
  if (foto.sort === "tavla") return <Bild source={foto.kalla} onError={fel} style={{ width: bredd, height: hojd }} accessible={hel} accessibilityLabel={alt} />;
  /* I en liten ruta syns bara ett hörn av paketfotot. Där står kartongen för sig. */
  if (foto.form === "kartong") return bredd < 80
    ? <Bild source={bild(KARTONG, bredd)} style={{ width: bredd, height: hojd }} contentFit="contain" contentPosition="bottom" accessible={false} />
    : <Bild source={scener.paket} style={{ width: bredd, height: hojd }} accessible={false} />;
  return (
    <View style={{ width: bredd, height: hojd, paddingHorizontal: bredd * 0.08 }}>
      <Bild source={bild(foto.vag, bredd)} onError={fel} style={{ flex: 1 }} contentFit="contain" contentPosition="bottom" accessible={hel} accessibilityLabel={alt} />
    </View>
  );
}
