import type { Friform } from "@kardua/shopify";
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { bild, scener } from "@/lib/bilder";
import { fotoUri } from "@/lib/foto";
import type { Hyllsko } from "@/lib/kund";
import { finnSko } from "@/lib/skor";
import { platsPa, rader } from "@/lib/vagg";
import { Bild } from "./Bild";
import { Text } from "./Text";
import { Tryck } from "./Tryck";

/* Bilden visar tre plan. Måtten är andelar av skärmens bredd, uträknade ur samma foto som på sajten. */
const PLANHOJD = 0.3753;
/** Framkanten under det nedersta planet, där namnen står. */
const KANT = 0.0752;
/** Var skon står på vart och ett av de tre planen, och namnet under. Räknat från planets överkant, i andelar av dess höjd. */
const GOLV = [0.877, 0.906, 0.927] as const;
const NAMN = [0.888, 0.934, 1.005] as const;
/** Planet i fotot som hör till raden. Efter tredje raden upprepas de två nedersta. */
const planFor = (rad: number, antal: number) => (rad < 3 ? rad : antal - rad === 1 && (rad - 3) % 2 === 0 ? 2 : 1 + ((rad - 3) % 2));
const MITT = [0.275, 0.7253] as const;
/** b: skons bredd. h: bildens höjd mot bredden. fot: luften under sulan i den frilagda bilden, där skuggan ligger. */
export const former = {
  hog: { b: 0.337, h: 0.6452, fot: 0.0437 },
  ballerina: { b: 0.397, h: 0.4318, fot: 0.0661 },
  kartong: { b: 0.381, h: 0.4032, fot: 0.07 },
  lag: { b: 0.4525, h: 0.3493, fot: 0.0808 },
  hel: { b: 0.4525, h: 0.5484, fot: 0.051 },
  skaft: { b: 0.39, h: 0.8387, fot: 0.034 },
} as const satisfies Record<Friform | "kartong", { b: number; h: number; fot: number }>;

/** Skor utan foto står i sin kartong, så att platsen aldrig gapar tom. */
export const KARTONG = "/bilder/kartong-fri.webp";

/** Hyllan i väggen, fotograferad. Skärmläsaren får samma skor som en lista under bilden, med dagar och vård. */
export function Vagg({ skor, bredd }: { skor: Hyllsko[]; bredd: number }) {
  const plan = bredd * PLANHOJD;
  const kant = bredd * KANT;
  const hel = { width: bredd, height: plan * 3 + kant };
  const antal = rader(skor.length);
  /* Fler än sex skor: de två nedersta planen upprepas. Skarven ligger i hyllans framkant. */
  const extra = Array.from({ length: Math.ceil((antal - 3) / 2) }, (_, i) => Math.min(2, antal - 3 - i * 2));
  return (
    <View style={{ height: plan * antal + kant, overflow: "hidden" }} aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {[3, ...extra].map((n, i) => (
        <View key={i} style={{ position: "absolute", top: plan * (i ? 3 + (i - 1) * 2 : 0), width: bredd, height: plan * n + kant, overflow: "hidden" }}>
          <Bild source={scener.hyllvagg} style={{ ...hel, marginTop: -plan * (3 - n) }} accessible={false} />
        </View>
      ))}
      {skor.map((s, i) => <Star key={s.id} sko={s} bredd={bredd} plan={plan} antal={antal} {...platsPa(i)} />)}
    </View>
  );
}

/** Dagens sko, ensam på ett plan. Eget foto och skor utan bild visas som i Hyllbild. */
export function Ensam({ fri, form, bredd, alt }: { fri: string; form: keyof typeof former; bredd: number; alt: string }) {
  const zoom = 1.8497;
  const hojd = bredd * zoom * PLANHOJD;
  const m = former[form];
  const b = m.b * zoom * bredd;
  const h = b * m.h;
  return (
    <View style={{ width: bredd, height: hojd, overflow: "hidden" }}>
      <Bild source={scener.hyllplan} style={StyleSheet.absoluteFill} accessible={false} />
      <Bild source={bild(fri, b)} contentFit="contain" contentPosition="bottom" style={{ position: "absolute", left: (bredd - b) / 2, top: hojd * GOLV[0] - h + m.fot * h, width: b, height: h }} accessible accessibilityLabel={alt} />
    </View>
  );
}

function Star({ sko, bredd, plan, antal, rad, kol }: { sko: Hyllsko; bredd: number; plan: number; antal: number; rad: number; kol: 0 | 1 }) {
  const router = useRouter();
  const ur = finnSko(sko.handle);
  const foto = sko.foto ? { uri: fotoUri(sko.foto) } : ur && !ur.bilder.fri ? bild(ur.bilder.kort, 84) : null;
  const m = former[ur ? (ur.bilder.form ?? "lag") : "kartong"];
  const b = m.b * bredd;
  const h = b * m.h;
  const x = MITT[kol] * bredd - (kol * bredd) / 2;
  const i = planFor(rad, antal);
  const golv = plan * GOLV[i]!;
  return (
    <Tryck ner={0.985} accessible={false} onPress={() => router.push({ pathname: "/hyllan/[id]", params: { id: sko.id } })} style={{ position: "absolute", left: (kol * bredd) / 2, top: rad * plan, width: bredd / 2, height: plan * 1.02 }}>
      {foto
        ? <Bild source={foto} style={[stil.tavla, { left: x - bredd * 0.104, bottom: plan * 1.02 - golv, width: bredd * 0.208, height: bredd * 0.26 }]} accessible={false} />
        : <Bild source={bild(ur?.bilder.fri ?? KARTONG, b)} contentFit="contain" contentPosition="bottom" style={{ position: "absolute", left: x - b / 2, top: golv - h + m.fot * h, width: b, height: h }} accessible={false} />}
      <Text sort="knapp" numberOfLines={1} maxFontSizeMultiplier={1.15} style={[stil.namn, { top: plan * NAMN[i]!, left: x - bredd * 0.22, width: bredd * 0.44 }]}>{sko.namn}</Text>
    </Tryck>
  );
}

const stil = StyleSheet.create({
  /* Väggen är ljus även när telefonen är i mörkt läge, så namnet är alltid mörkt. */
  namn: { position: "absolute", textAlign: "center", color: "#0B1330", fontSize: 15, lineHeight: 19 },
  /* Ett eget foto står lutat mot väggen som en tavla. */
  tavla: { position: "absolute", borderWidth: 5, borderColor: "#FBFAF7", boxShadow: "4px 3px 9px rgba(20, 24, 46, 0.38)" },
});
