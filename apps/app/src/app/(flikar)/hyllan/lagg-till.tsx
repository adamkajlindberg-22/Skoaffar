import { blanda, type Sko } from "@kardua/shopify";
import { useRouter } from "expo-router";
import { useRef, useState, type RefObject } from "react";
import { StyleSheet, useWindowDimensions, View, type ScrollViewInstance, type TextInputInstance, type ViewInstance } from "react-native";
import { Bild } from "@/komponenter/Bild";
import { Falt } from "@/komponenter/Falt";
import { Knapp } from "@/komponenter/Knapp";
import { useLjus } from "@/komponenter/Ljus";
import { SIDA, Skarm } from "@/komponenter/Skarm";
import { Storlekar } from "@/komponenter/Storlekar";
import { Text } from "@/komponenter/Text";
import { Topprad } from "@/komponenter/Topprad";
import { Tryck } from "@/komponenter/Tryck";
import { Val } from "@/komponenter/Val";
import { bild } from "@/lib/bilder";
import { tolkaGanger, tolkaPris, tolkaStorlek } from "@/lib/form";
import { sparaFoto, taFoto, valjFoto, type Valtfoto } from "@/lib/foto";
import { skapaFotoval } from "@/lib/fotoval";
import { laggPaHyllan, useFotpass } from "@/lib/kund";
import { kannKlart } from "@/lib/kann";
import { basta } from "@/lib/passa";
import { useSkor } from "@/lib/skor";
import { t } from "@/lib/texter";
import { Skobild } from "@/komponenter/Skobild";
import { Ingaskor } from "@/komponenter/Butiken";
import { franButik } from "@kardua/shopify";

type Sort = "kardua" | "egen";
const material = ["lader", "mocka", "textil", "gummi", "annat"] as const;
const vader = ["torrt", "varme", "regn", "slask", "minusgrader"] as const;

export default function Laggtill() {
  const rulle = useRef<ScrollViewInstance>(null);
  const [sort, valj] = useState<Sort>("kardua");
  /* Formuläret ligger kvar i minnet, så att det kunden har skrivit finns där efter en titt bland våra skor. */
  const [oppnad, sattOppnad] = useState(false);
  return (
    <Skarm ref={rulle}>
      <Topprad />
      <View style={stil.del}>
        <Text sort="rubrik">{t("hyllan.laggTill")}</Text>
        <Val etikett={t("hyllan.laggTill")} val={[["kardua", t("hyllan.fran")], ["egen", t("hyllan.egen")]]} valda={[sort]} valj={(v) => { valj(v); if (v === "egen") sattOppnad(true); }} />
        {sort === "kardua" && <UrButiken />}
        {oppnad && <View style={[stil.egen, sort === "kardua" && stil.dold]}><Egen rulle={rulle} /></View>}
      </View>
    </Skarm>
  );
}

function UrButiken() {
  const skor = useSkor();
  const router = useRouter();
  const pass = useFotpass();
  const { width, fontScale } = useWindowDimensions();
  const [vald, valj] = useState<Sko | null>(null);
  const [eu, sattEu] = useState<number | null>(null);
  const [forut, sattForut] = useState("");
  const ganger = tolkaGanger(forut);
  const enspalt = fontScale > 1.4;
  const b = enspalt ? width - 2 * SIDA : (width - 2 * SIDA - 12) / 2;
  if (vald) {
    const spara = () => {
      if (!ganger.ok) return;
      laggPaHyllan({ ...franButik(vald, eu), forut: ganger.antal });
      kannKlart();
      router.back();
    };
    return (
      <>
        <Skobild sko={vald} bredd={width} hojd={width * 0.8} style={{ marginHorizontal: -SIDA }} />
        <View style={{ gap: 6 }}>
          <Text sort="mellan">{vald.namn}</Text>
          <Text>{t("app.hyllan.storlek")}</Text>
          <Storlekar sko={{ ...vald, storlekar: vald.storlekar.map((s) => ({ ...s, iLager: true })) }} eu={eu} valj={sattEu} sitter={pass ? (basta(vald, pass.par)?.storlek.eu ?? null) : null} />
        </View>
        <Ganger value={forut} satt={sattForut} fel={!ganger.ok} />
        <Knapp av={eu === null} onPress={spara}>{t("hyllan.staller")}</Knapp>
        <Knapp sort="text" onPress={() => { valj(null); sattEu(null); sattForut(""); }}>{t("gemensamt.visaAlla")}</Knapp>
      </>
    );
  }
  if (!skor.length) return <Ingaskor />;
  return (
    <View style={stil.rutnat}>
      {blanda(skor).map((s) => (
        <Tryck key={s.handle} ner={0.985} accessibilityLabel={s.namn} onPress={() => valj(s)} style={{ width: b, gap: 8 }}>
          <Skobild sko={s} bredd={b} />
          <Text sort="stark">{s.namn}</Text>
        </Tryck>
      ))}
      {skor[0]?.exempel && <Text sort="liten" farg="tyst">{t("gemensamt.exempel")}</Text>}
    </View>
  );
}

/** Skor man redan äger är sällan nya. Med ett ungefär stämmer priset per gång från början. */
function Ganger({ value, satt, fel }: { value: string; satt: (v: string) => void; fel: boolean }) {
  return <Falt etikett={t("hyllan.ganger")} hjalp={t("app.hyllan.gangerHjalp")} keyboardType="number-pad" inputMode="numeric" value={value} onChangeText={satt} maxLength={4} fel={fel ? t("hyllan.gangerFel") : null} />;
}

function Egen({ rulle }: { rulle: RefObject<ScrollViewInstance | null> }) {
  const router = useRouter();
  const ljus = useLjus();
  const { width } = useWindowDimensions();
  const [namn, sattNamn] = useState("");
  const [foto, sattFoto] = useState<Valtfoto | null>(null);
  const [mat, sattMat] = useState<(typeof material)[number]>("lader");
  const [klarar, sattKlarar] = useState<(typeof vader)[number][]>([]);
  const [pris, sattPris] = useState("");
  const [forut, sattForut] = useState("");
  const [provat, sattProvat] = useState(false);
  const [fotofel, sattFotofel] = useState<string | null>(null);
  const [fotoval] = useState(skapaFotoval);
  const sparar = useRef(false);
  const [storlek, sattStorlek] = useState("");
  const namnfalt = useRef<TextInputInstance>(null);
  const forsta = useRef<ViewInstance>(null);
  const vadren = useRef<ViewInstance>(null);
  const rutan = useRef<ViewInstance>(null);
  const kronor = tolkaPris(pris);
  const ganger = tolkaGanger(forut);
  const matt = tolkaStorlek(storlek);
  /* Det första som saknas rullas fram. Annars ser knappen död ut, för felet står utanför skärmen. */
  const tillFelet = (mal: RefObject<ViewInstance | null>) => mal.current?.measureInWindow((_x, y) => {
    rutan.current?.measureInWindow((_rx, ry) => rulle.current?.scrollTo({ y: Math.max(0, y - ry + 90), animated: true }));
  });

  const ta = async (hur: () => Promise<Valtfoto | null | "nekad">) => {
    try {
      const f = await fotoval.valj(hur);
      if (f === "nekad") return sattFotofel(t("app.studion.nekad"));
      if (f) { sattFoto(f); sattFotofel(null); }
    } catch {
      sattFotofel(t("hyllan.fotoFel"));
    }
  };
  const spara = async () => {
    if (sparar.current) return;
    sattProvat(true);
    if (!namn.trim()) { tillFelet(forsta); return namnfalt.current?.focus(); }
    if (!matt.ok) return tillFelet(forsta);
    if (!klarar.length) return tillFelet(vadren);
    if (!kronor.ok || !ganger.ok) return;
    /* Går fotot inte att spara kommer skon ändå med. Namnet räcker för att räkna. */
    sparar.current = true;
    const fotot = await fotoval.invanta(foto);
    if (fotot === undefined) { sparar.current = false; return; }
    const fil = fotot ? await sparaFoto(fotot).catch(() => null) : null;
    laggPaHyllan({ namn: namn.trim(), eu: matt.eu, foto: fil, material: mat, vader: klarar, pris: kronor.kronor, forut: ganger.antal });
    kannKlart();
    router.back();
  };

  return (
    <View ref={rutan} style={stil.egen} collapsable={false}>
      <View ref={forsta} style={stil.egen} collapsable={false}>
        <Falt ref={namnfalt} etikett={t("hyllan.namn")} hjalp={t("hyllan.namnExempel")} value={namn} onChangeText={sattNamn} maxLength={40} fel={provat && !namn.trim() ? t("hyllan.namnFel") : null} />
        <Falt etikett={t("hyllan.storlekFalt")} hjalp={t("hyllan.storlekHjalp")} keyboardType="decimal-pad" inputMode="decimal" value={storlek} onChangeText={sattStorlek} maxLength={5} fel={provat && !matt.ok ? t("hyllan.storlekFel") : null} />
      </View>
      <View style={stil.grupp}>
        <Text sort="stark">{t("hyllan.foto")}</Text>
        {foto && <Bild source={foto.uri} style={{ width, height: width * 0.75, marginHorizontal: -SIDA, backgroundColor: ljus.yta }} accessibilityLabel={t("hyllan.foto")} />}
        <View style={stil.knappar}>
          <Knapp sort="ram" onPress={() => void ta(valjFoto)}>{foto ? t("hyllan.bytFoto") : t("hyllan.fotoVal")}</Knapp>
          <Knapp sort="ram" onPress={() => void ta(taFoto)}>{t("app.studion.taFoto")}</Knapp>
        </View>
        {fotofel ? <Text sort="liten" farg="fel" accessibilityRole="alert">{fotofel}</Text> : <Text sort="liten" farg="tyst">{t("app.hyllan.fotoHjalp")}</Text>}
      </View>
      <View style={stil.grupp}>
        <Text sort="stark">{t("hyllan.material")}</Text>
        <Val etikett={t("hyllan.material")} val={material.map((m) => [m, t(`material.${m}`)] as const)} valda={[mat]} valj={sattMat} />
      </View>
      <View ref={vadren} style={stil.grupp} collapsable={false}>
        <Text sort="stark">{t("app.hyllan.klarar")}</Text>
        <Val flera etikett={t("app.hyllan.klarar")} val={vader.map((v) => [v, t(`vader.${v}`)] as const)} valda={klarar} valj={(v) => sattKlarar((k) => (k.includes(v) ? k.filter((x) => x !== v) : [...k, v]))} />
        {provat && !klarar.length ? <Text sort="liten" farg="fel" accessibilityRole="alert">{t("app.hyllan.klararFel")}</Text> : <Text sort="liten" farg="tyst">{t("app.hyllan.klararHjalp")}</Text>}
      </View>
      <Falt etikett={t("hyllan.pris")} hjalp={t("hyllan.prisHjalp")} enhet="kr" keyboardType="number-pad" inputMode="numeric" value={pris} onChangeText={sattPris} maxLength={9} fel={provat && !kronor.ok ? t("hyllan.prisFel") : null} />
      <Ganger value={forut} satt={sattForut} fel={provat && !ganger.ok} />
      <Knapp onPress={() => void spara()}>{t("hyllan.staller")}</Knapp>
    </View>
  );
}

const stil = StyleSheet.create({
  del: { paddingHorizontal: SIDA, gap: 24 },
  egen: { gap: 24 },
  dold: { display: "none" },
  rutnat: { flexDirection: "row", flexWrap: "wrap", columnGap: 12, rowGap: 20 },
  grupp: { gap: 10 },
  knappar: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
});
