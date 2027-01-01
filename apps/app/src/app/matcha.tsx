import { grad, plaggen, plaggton, type Klader, type Plagg, type Sko } from "@kardua/shopify";
import { antalGanger } from "@kardua/passform";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Byxor } from "@/komponenter/Byxor";
import { Hyllbild } from "@/komponenter/Hyllbild";
import { Knapp } from "@/komponenter/Knapp";
import { useLjus } from "@/komponenter/Ljus";
import { Plaggfoto } from "@/komponenter/Plaggfoto";
import { Sedan } from "@/komponenter/Sedan";
import { SIDA, Skarm } from "@/komponenter/Skarm";
import { Skokort } from "@/komponenter/Skokort";
import { Bild } from "@/komponenter/Bild";
import { Text } from "@/komponenter/Text";
import { Topprad } from "@/komponenter/Topprad";
import { Tryck } from "@/komponenter/Tryck";
import { Tyg } from "@/komponenter/Tyg";
import { Val } from "@/komponenter/Val";
import { bild } from "@/lib/bilder";
import { taFoto, valjFoto, type Valtfoto } from "@/lib/foto";
import { kannVal } from "@/lib/kann";
import { useFotpass, useHylla } from "@/lib/kund";
import { arPlagg, battre, hyllanTill, iFotot, kladval, skorTill, type Fotosko } from "@/lib/matcha";
import type { Lastfarg } from "@/lib/plaggfarg";
import { useSkor } from "@/lib/skor";
import { t, versal } from "@/lib/texter";

const LUFT = 6;
const FLEST = 4;

/** Matcha. Kunden väljer färgen på plagget, byxorna i fotot byter färg och skorna som går till visas under. */
export default function Matcha() {
  const { width, fontScale, height } = useWindowDimensions();
  const { farg } = useLocalSearchParams<{ farg?: string }>();
  const skor = useSkor();
  const [plagg, sattPlagg] = useState<Plagg>(arPlagg(farg) ? farg : "marin");
  /** Färgen ur kundens eget foto. Den syns på byxorna, men skorna väljs efter plagget den liknar mest. */
  const [egen, sattEgen] = useState<string | null>(null);
  const [valdSko, valjSko] = useState<Fotosko | null>(null);
  const [klader, sattKlader] = useState<Klader>("alla");
  const [foto, sattFoto] = useState<Valtfoto | null>(null);
  const [fel, sattFel] = useState<string | null>(null);

  const namn = t(`matcha.plagg.${plagg}`).toLowerCase();
  const sko = valdSko ?? battre(plagg);
  const skofarg = iFotot.find(([h]) => h === sko)![1];
  const iRad = fontScale > 1.5 ? 4 : 8;
  const prov = (width - SIDA * 2 - LUFT * (iRad - 1)) / iRad;
  const ta = async (hur: () => Promise<Valtfoto | null | "nekad">) => {
    const nytt = await hur().catch(() => "trasig" as const);
    if (nytt === "nekad" || nytt === "trasig") return sattFel(t(nytt === "nekad" ? "app.studion.nekad" : "studion.stall.fotofel"));
    sattFel(null);
    if (nytt) sattFoto(nytt);
  };
  const klar = (l: Lastfarg) => { kannVal(); sattPlagg(l.plagg); sattEgen(l.ton); sattFoto(null); };
  if (foto) return <Plaggfoto key={foto.uri} foto={foto} klar={klar} stang={() => sattFoto(null)} byt={() => void ta(valjFoto)} fel={fel} />;

  return (
    <Skarm utanFlikar stannar={2}>
      <Topprad />
      <View style={stil.topp}><Text sort="rubrik">{t("matcha.rubrik")}</Text></View>
      {/* Fotot står kvar medan man provar färger, men får inte ta hela skärmen på en liten telefon. */}
      <Byxor ton={egen ?? plaggton[plagg]} sko={sko} bredd={width} hojd={Math.min(width * 0.86, height * 0.42)} alt={t("matcha.scen", { plagg: t(`matcha.byxor.${plagg}`), sko: t(`matcha.skor.${skofarg}`) })} />
      <View style={[stil.del, { paddingTop: 16 }]}>
        <View style={{ gap: 10 }}>
          <Text sort="stark" accessibilityLiveRegion="polite">{t("matcha.farger")}: {egen ? t("matcha.dinFarg").toLowerCase() : namn}</Text>
          <View style={stil.prover} accessibilityRole="radiogroup" accessibilityLabel={t("matcha.farger")}>
            {plaggen.map((p) => <Prov key={p} bredd={prov} ton={plaggton[p]} namn={t(`matcha.plagg.${p}`)} pa={!egen && p === plagg} valj={() => { kannVal(); sattPlagg(p); sattEgen(null); }} />)}
          </View>
          <View style={stil.foto}>
            <Knapp sort="text" onPress={() => void ta(taFoto)}>{t("matcha.fota")}</Knapp>
            <Knapp sort="text" onPress={() => void ta(valjFoto)}>{t("app.studion.valjFoto")}</Knapp>
          </View>
          {fel && <Text farg="fel" accessibilityRole="alert">{fel}</Text>}
        </View>
        <View style={{ gap: 8 }}>
          <Text accessibilityLiveRegion="polite"><Text sort="stark">{t("matcha.paret", { namn: t(`farg.${skofarg}`), plagg: namn })}</Text> {t(`matcha.dom.g${grad(plagg, skofarg)}`)}</Text>
          <View style={stil.skor} accessibilityRole="radiogroup" accessibilityLabel={t("matcha.skon")}>
            {iFotot.map(([h, f]) => <Skoval key={h} handle={h} namn={t(`farg.${f}`)} bredd={(width - SIDA * 2 - 24) / 4} pa={h === sko} valj={() => { kannVal(); valjSko(h); }} />)}
          </View>
        </View>
      </View>
      <Svaret key={plagg} plagg={plagg} namn={namn} skor={skor} klader={klader} sattKlader={sattKlader} bredd={width} />
      <Sedan fran="matcha" utanFoto />
    </Skarm>
  );
}

function Prov({ bredd, ton, namn, pa, valj }: { bredd: number; ton: string; namn: string; pa: boolean; valj: () => void }) {
  const ljus = useLjus();
  return (
    <Tryck accessibilityRole="radio" accessibilityLabel={namn} accessibilityState={{ checked: pa }} aria-checked={pa} hitSlop={{ left: LUFT / 2, right: LUFT / 2 }} onPress={valj} style={[stil.prov, { borderBottomColor: pa ? ljus.text : "transparent" }]}>
      <Tyg ton={ton} bredd={bredd} />
    </Tryck>
  );
}

function Skoval({ handle, namn, bredd, pa, valj }: { handle: Fotosko; namn: string; bredd: number; pa: boolean; valj: () => void }) {
  const ljus = useLjus();
  return (
    <Tryck accessibilityRole="radio" accessibilityLabel={namn} accessibilityState={{ checked: pa }} aria-checked={pa} onPress={valj} style={[stil.sko, { borderBottomColor: pa ? ljus.text : "transparent" }]}>
      <Bild source={bild(`/bilder/${handle}-fri.webp`, bredd)} contentFit="contain" contentPosition="bottom" style={{ width: bredd, height: bredd * 0.47 }} accessible={false} />
    </Tryck>
  );
}

/** Skorna till plagget, med det egna paret först. */
function Svaret({ plagg, namn, skor, klader, sattKlader, bredd }: { plagg: Plagg; namn: string; skor: Sko[]; klader: Klader; sattKlader: (k: Klader) => void; bredd: number }) {
  const router = useRouter();
  const ljus = useLjus();
  const mina = hyllanTill(plagg, useHylla(), skor).slice(0, 3);
  const pass = useFotpass();
  const { grupper, bra, hoppa } = skorTill(plagg, skor, klader, pass?.par ?? null);
  return (
    <View style={stil.svar}>
      <View style={stil.del}>
        <Text sort="rubrik">{t("matcha.till", { plagg: namn })}</Text>
        <Val etikett={t("matcha.klader")} val={kladval.map((k) => [k, t(`matcha.val.${k}`)] as const)} valda={[klader]} valj={(k) => { kannVal(); sattKlader(k); }} />
        {mina.length > 0 && (
          <View style={{ gap: 10 }}>
            <View style={{ gap: 4 }}><Text sort="mellan">{t("matcha.har")}</Text><Text>{t("matcha.harText")}</Text></View>
            {mina.map(({ sko, grad: g }) => (
              <Tryck key={sko.id} ner={0.985} accessibilityRole="link" accessibilityLabel={`${sko.namn}. ${t(`matcha.dom.g${g}`)} ${t("matcha.burna", { antal: antalGanger(sko) })}`} onPress={() => router.push({ pathname: "/hyllan/[id]", params: { id: sko.id } }, { withAnchor: true })} style={[stil.min, { borderTopColor: ljus.kant }]}>
                <Hyllbild sko={sko} bredd={112} hojd={56} />
                <View style={stil.vaxer}><Text sort="stark">{sko.namn}</Text><Text farg="tyst">{t(`matcha.dom.g${g}`)} {t("matcha.burna", { antal: antalGanger(sko) })}</Text></View>
              </Tryck>
            ))}
          </View>
        )}
      </View>
      {grupper.map((g) => <Grupp key={`${klader}-${g.skal}`} rubrik={t(`matcha.skal.${g.skal}.rubrik`)} text={t(`matcha.skal.${g.skal}.text`)} skor={g.skor} bredd={bredd} />)}
      {bra.length > 0 && <Grupp key={`${klader}-bra`} rubrik={t("matcha.ocksa")} skor={bra} bredd={bredd} />}
      <View style={stil.del}>
        {!grupper.length && !bra.length && <Text sort="ingress">{t("matcha.ingen", { plagg: namn })}</Text>}
        {hoppa.length > 0 && (
          <View style={{ gap: 8 }}>
            <Text sort="mellan">{t("matcha.hoppa")}</Text>
            {hoppa.map((h) => <Text key={h.skal}>{versal(t(`matcha.hoppa${h.skal}`, { farger: h.farger.map((f) => t(`matcha.skor.${f}`)).join(` ${t("matcha.och")} `), plagg: namn }))}</Text>)}
          </View>
        )}
        <Text sort="liten" farg="tyst">{t("matcha.tumregel")}</Text>
      </View>
    </View>
  );
}

/** Skälet först, och sedan skorna två och två. Fler än fyra visas när man ber om det. */
function Grupp({ rubrik, text, skor, bredd }: { rubrik: string; text?: string; skor: readonly Sko[]; bredd: number }) {
  const [hela, visaHela] = useState(false);
  const visas = hela || skor.length <= FLEST + 1 ? skor : skor.slice(0, FLEST);
  const rader = Array.from({ length: Math.ceil(visas.length / 2) }, (_, i) => visas.slice(i * 2, i * 2 + 2));
  return (
    <View>
      <View style={[stil.del, stil.skal]}><Text sort="mellan">{rubrik}</Text>{text && <Text>{text}</Text>}</View>
      {rader.map((rad) => (
        <View key={rad[0]!.handle} style={stil.par}>
          {rad.map((s, i) => <Skokort key={s.handle} sko={s} bredd={rad.length === 2 ? (bredd - 2) / 2 : bredd} plats={rad.length === 1 ? "hel" : i ? "hoger" : "vanster"} />)}
        </View>
      ))}
      {visas.length < skor.length && <Knapp sort="ram" style={stil.fler} onPress={() => visaHela(true)}>{t("matcha.fler", { antal: skor.length - visas.length })}</Knapp>}
    </View>
  );
}

const stil = StyleSheet.create({
  topp: { paddingHorizontal: SIDA, paddingBottom: 14 },
  del: { paddingHorizontal: SIDA, gap: 22 },
  prover: { flexDirection: "row", flexWrap: "wrap", gap: LUFT, rowGap: 2, paddingTop: 2 },
  prov: { minHeight: 44, justifyContent: "center", borderBottomWidth: 3, paddingVertical: 4 },
  foto: { flexDirection: "row", flexWrap: "wrap", columnGap: 24 },
  skor: { flexDirection: "row", gap: 8 },
  sko: { minHeight: 48, justifyContent: "flex-end", borderBottomWidth: 3, paddingBottom: 6 },
  svar: { paddingTop: 36, gap: 30 },
  min: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 72, borderTopWidth: 1, paddingVertical: 8 },
  vaxer: { flex: 1 },
  skal: { gap: 4, paddingBottom: 14 },
  par: { flexDirection: "row", gap: 2 },
  fler: { marginHorizontal: SIDA },
});
