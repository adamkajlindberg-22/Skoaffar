import { useEffect, useState } from "react";
import { View } from "react-native";
import { kannKlart } from "@/lib/kann";
import { adress, hamta } from "@/lib/server";
import { skrivTal, sprak, t } from "@/lib/texter";
import { Falt } from "./Falt";
import { Knapp } from "./Knapp";
import { Text } from "./Text";

/* Frågas en gång. Så länge servern inte har svarat syns inget löfte. */
let kan: Promise<boolean> | null = null;
const kanBevaka = () => (kan ??= adress ? hamta<{ bevaka?: boolean }>("/api/lage").then((l) => l.bevaka === true).catch(() => { kan = null; return false; }) : Promise.resolve(false));

/** Storleken är slut. Kunden lämnar sin adress och får ett enda mejl när den finns igen, precis som på sajten. */
export function Bevaka({ handle, eu }: { handle: string; eu: number }) {
  const [gar, sattGar] = useState(false);
  const [oppen, oppna] = useState(false);
  const [epost, sattEpost] = useState("");
  const [lage, sattLage] = useState<"skriver" | "skickar" | "klart" | "finns" | "felEpost" | "fel">("skriver");
  useEffect(() => { let kvar = true; void kanBevaka().then((ja) => { if (kvar) sattGar(ja); }); return () => { kvar = false; }; }, []);
  if (!gar) return null;
  const storlek = skrivTal(eu), ord = { storlek, epost: epost.trim() };
  if (lage === "klart" || lage === "finns") return <Text sort="stark" accessibilityLiveRegion="polite">{t(`produkt.bevaka.${lage}`, ord)}</Text>;
  if (!oppen) return <Knapp sort="ram" onPress={() => oppna(true)}>{t("produkt.bevaka.knapp", { storlek })}</Knapp>;
  const skicka = async () => {
    if (!/^\S+@\S+\.\S+$/.test(epost.trim())) return sattLage("felEpost");
    sattLage("skickar");
    try {
      const { finns } = await hamta<{ finns?: boolean }>("/api/bevaka", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ epost: epost.trim(), handle, eu, sprak }) });
      sattLage(finns ? "finns" : "klart");
      kannKlart();
    } catch { sattLage("fel"); }
  };
  return (
    <View style={{ gap: 10 }}>
      <Falt etikett={t("produkt.bevaka.epost")} hjalp={t("produkt.bevaka.liten")} fel={lage === "fel" || lage === "felEpost" ? t(`produkt.bevaka.${lage}`) : null} value={epost} onChangeText={(v) => { sattEpost(v); sattLage("skriver"); }} autoFocus keyboardType="email-address" inputMode="email" autoComplete="email" textContentType="emailAddress" autoCapitalize="none" autoCorrect={false} returnKeyType="send" onSubmitEditing={() => void skicka()} maxLength={200} />
      <Knapp sort="ram" av={lage === "skickar"} onPress={() => void skicka()}>{t(lage === "skickar" ? "produkt.bevaka.skickar" : "produkt.bevaka.skicka")}</Knapp>
    </View>
  );
}
