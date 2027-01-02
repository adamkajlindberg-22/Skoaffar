import type { Ovanform } from "@kardua/design";
import type { Snorningsnamn } from "@kardua/passform";
import type { ImageSource } from "expo-image";
import { PixelRatio } from "react-native";
import { iBredd } from "./bildbredd";
import { adress } from "./server";

/* Metro packar bara bilder som står utskrivna här. Vägarna är desamma som på sajten. */
const inbyggda: Record<string, number> = {
  "omvag": require("../../assets/bilder/omvag.webp"), "kvarter": require("../../assets/bilder/kvarter.webp"), "backe": require("../../assets/bilder/backe.webp"), "torg": require("../../assets/bilder/torg.webp"),
  "sent": require("../../assets/bilder/sent.webp"), "trapp": require("../../assets/bilder/trapp.webp"), "vals": require("../../assets/bilder/vals.webp"), "kaj": require("../../assets/bilder/kaj.webp"),
  "omvag-liten": require("../../assets/bilder/omvag-liten.webp"), "kvarter-liten": require("../../assets/bilder/kvarter-liten.webp"), "backe-liten": require("../../assets/bilder/backe-liten.webp"), "torg-liten": require("../../assets/bilder/torg-liten.webp"),
  "sent-liten": require("../../assets/bilder/sent-liten.webp"), "trapp-liten": require("../../assets/bilder/trapp-liten.webp"), "vals-liten": require("../../assets/bilder/vals-liten.webp"), "kaj-liten": require("../../assets/bilder/kaj-liten.webp"),
  "omvag-dag": require("../../assets/bilder/omvag-dag.webp"), "kvarter-dag": require("../../assets/bilder/kvarter-dag.webp"), "sent-dag": require("../../assets/bilder/sent-dag.webp"), "kaj-dag": require("../../assets/bilder/kaj-dag.webp"),
  "omvag-rontgen": require("../../assets/bilder/omvag-rontgen.webp"),
  "omvag-nara-1": require("../../assets/bilder/omvag-nara-1.webp"), "omvag-nara-2": require("../../assets/bilder/omvag-nara-2.webp"), "omvag-nara-3": require("../../assets/bilder/omvag-nara-3.webp"),
  "kvarter-nara-1": require("../../assets/bilder/kvarter-nara-1.webp"), "kvarter-nara-2": require("../../assets/bilder/kvarter-nara-2.webp"), "kvarter-nara-3": require("../../assets/bilder/kvarter-nara-3.webp"),
  "backe-nara-1": require("../../assets/bilder/backe-nara-1.webp"), "backe-nara-2": require("../../assets/bilder/backe-nara-2.webp"), "backe-nara-3": require("../../assets/bilder/backe-nara-3.webp"),
  "torg-nara-1": require("../../assets/bilder/torg-nara-1.webp"), "torg-nara-2": require("../../assets/bilder/torg-nara-2.webp"), "torg-nara-3": require("../../assets/bilder/torg-nara-3.webp"),
  "sent-nara-1": require("../../assets/bilder/sent-nara-1.webp"), "sent-nara-2": require("../../assets/bilder/sent-nara-2.webp"), "sent-nara-3": require("../../assets/bilder/sent-nara-3.webp"),
  "trapp-nara-1": require("../../assets/bilder/trapp-nara-1.webp"), "trapp-nara-2": require("../../assets/bilder/trapp-nara-2.webp"), "trapp-nara-3": require("../../assets/bilder/trapp-nara-3.webp"),
  "vals-nara-1": require("../../assets/bilder/vals-nara-1.webp"), "vals-nara-2": require("../../assets/bilder/vals-nara-2.webp"), "vals-nara-3": require("../../assets/bilder/vals-nara-3.webp"),
  "kaj-nara-1": require("../../assets/bilder/kaj-nara-1.webp"), "kaj-nara-2": require("../../assets/bilder/kaj-nara-2.webp"), "kaj-nara-3": require("../../assets/bilder/kaj-nara-3.webp"),
  "omvag-fri": require("../../assets/bilder/omvag-fri.webp"), "kvarter-fri": require("../../assets/bilder/kvarter-fri.webp"), "backe-fri": require("../../assets/bilder/backe-fri.webp"), "torg-fri": require("../../assets/bilder/torg-fri.webp"),
  /* Skorna från skoväggen, och ballerinan från sidan till raden med sorter. */
  "alle": require("../../assets/bilder/alle.webp"), "alle-liten": require("../../assets/bilder/alle-liten.webp"), "alle-fri": require("../../assets/bilder/alle-fri.webp"),
  "station": require("../../assets/bilder/station.webp"), "station-liten": require("../../assets/bilder/station-liten.webp"), "station-fri": require("../../assets/bilder/station-fri.webp"),
  "pol": require("../../assets/bilder/pol.webp"), "pol-liten": require("../../assets/bilder/pol-liten.webp"), "pol-fri": require("../../assets/bilder/pol-fri.webp"),
  "stig": require("../../assets/bilder/stig.webp"), "stig-liten": require("../../assets/bilder/stig-liten.webp"), "stig-fri": require("../../assets/bilder/stig-fri.webp"),
  "grus": require("../../assets/bilder/grus.webp"), "grus-liten": require("../../assets/bilder/grus-liten.webp"), "grus-fri": require("../../assets/bilder/grus-fri.webp"),
  "varv": require("../../assets/bilder/varv.webp"), "varv-liten": require("../../assets/bilder/varv-liten.webp"), "varv-fri": require("../../assets/bilder/varv-fri.webp"),
  "foaje": require("../../assets/bilder/foaje.webp"), "foaje-liten": require("../../assets/bilder/foaje-liten.webp"), "foaje-fri": require("../../assets/bilder/foaje-fri.webp"),
  "mote": require("../../assets/bilder/mote.webp"), "mote-liten": require("../../assets/bilder/mote-liten.webp"), "mote-fri": require("../../assets/bilder/mote-fri.webp"),
  "premiar": require("../../assets/bilder/premiar.webp"), "premiar-liten": require("../../assets/bilder/premiar-liten.webp"), "premiar-fri": require("../../assets/bilder/premiar-fri.webp"),
  "brygga": require("../../assets/bilder/brygga.webp"), "brygga-liten": require("../../assets/bilder/brygga-liten.webp"), "brygga-fri": require("../../assets/bilder/brygga-fri.webp"),
  "sondag": require("../../assets/bilder/sondag.webp"), "sondag-liten": require("../../assets/bilder/sondag-liten.webp"), "sondag-fri": require("../../assets/bilder/sondag-fri.webp"),
  "ballerina-fri": require("../../assets/bilder/ballerina-fri.webp"),
  /* Genomlysta, till lampan. Torg och Vals delar bild. */
  "alle-rontgen": require("../../assets/bilder/alle-rontgen.webp"), "station-rontgen": require("../../assets/bilder/station-rontgen.webp"), "pol-rontgen": require("../../assets/bilder/pol-rontgen.webp"), "stig-rontgen": require("../../assets/bilder/stig-rontgen.webp"), "grus-rontgen": require("../../assets/bilder/grus-rontgen.webp"), "varv-rontgen": require("../../assets/bilder/varv-rontgen.webp"), "foaje-rontgen": require("../../assets/bilder/foaje-rontgen.webp"), "mote-rontgen": require("../../assets/bilder/mote-rontgen.webp"), "premiar-rontgen": require("../../assets/bilder/premiar-rontgen.webp"), "brygga-rontgen": require("../../assets/bilder/brygga-rontgen.webp"), "sondag-rontgen": require("../../assets/bilder/sondag-rontgen.webp"), "ballerina-rontgen": require("../../assets/bilder/ballerina-rontgen.webp"),
  "torg-dag": require("../../assets/bilder/torg-dag.webp"), "vals-dag": require("../../assets/bilder/vals-dag.webp"),
  "kartong-fri": require("../../assets/bilder/kartong-fri.webp"),
  "sent-fri": require("../../assets/bilder/sent-fri.webp"), "trapp-fri": require("../../assets/bilder/trapp-fri.webp"), "vals-fri": require("../../assets/bilder/vals-fri.webp"), "kaj-fri": require("../../assets/bilder/kaj-fri.webp"),
};

export const scener = {
  heroDag: require("../../assets/bilder/hero-dag-mobil.webp"),
  heroRontgen: require("../../assets/bilder/hero-rontgen-mobil.webp"),
  ovanFot: require("../../assets/bilder/ovan-fot.webp"),
  regn: require("../../assets/bilder/regn.webp"),
  hyllan: require("../../assets/bilder/hyllan.webp"),
  hyllanFylld: require("../../assets/bilder/hyllan-fylld.webp"),
  hyllvagg: require("../../assets/bilder/hyllvagg.webp"),
  hyllplan: require("../../assets/bilder/hyllplan.webp"),
  paket: require("../../assets/bilder/paket.webp"),
  provrunda: require("../../assets/bilder/provrunda.webp"),
  studio: require("../../assets/bilder/studio.webp"),
  dans: require("../../assets/bilder/dans.webp"),
  kontor: require("../../assets/bilder/kontor.webp"),
  skogen: require("../../assets/bilder/trapp-par.webp"),
  bryggan: require("../../assets/bilder/borta.webp"),
  golvet: require("../../assets/bilder/vals-par.webp"),
  fotpass: require("../../assets/bilder/fotpass.webp"),
  gata: require("../../assets/bilder/svep-gata.webp"),
  motas: require("../../assets/bilder/svep-tva.webp"),
  kullersten: require("../../assets/bilder/plats-kullersten.webp"),
  sno: require("../../assets/bilder/plats-sno.webp"),
  tra: require("../../assets/bilder/plats-tra.webp"),
  trappa: require("../../assets/bilder/plats-trappa.webp"),
  snorning: require("../../assets/bilder/snorning.webp"),
  packa: require("../../assets/bilder/packa.webp"),
  disk: require("../../assets/bilder/disk.webp"),
  skovard: require("../../assets/bilder/skovard.webp"),
  skovagg: require("../../assets/bilder/skovagg.webp"),
  skovaggHog: require("../../assets/bilder/skovagg-telefon.webp"),
  verkstad: require("../../assets/bilder/verkstad.webp"),
  byxor: require("../../assets/bilder/matcha-byxor.webp"),
  veck: require("../../assets/bilder/matcha-veck.webp"),
  tygform: require("../../assets/bilder/tyg-form.webp"),
  tygvav: require("../../assets/bilder/tyg-vav.webp"),
} as const satisfies Record<string, number>;

/** Fotot i Matcha med var och en av skorna på. Byxorna är vita och färgas i komponenter/Byxor.tsx. */
export const matchfoton = {
  omvag: require("../../assets/bilder/matcha-omvag.webp"),
  kvarter: require("../../assets/bilder/matcha-kvarter.webp"),
  sent: require("../../assets/bilder/matcha-sent.webp"),
  kaj: require("../../assets/bilder/matcha-kaj.webp"),
} as const satisfies Record<string, number>;

/** Varje sort genomlyst uppifrån, i samma skala som scener.ovanFot. */
export const ovanbild: Record<Ovanform, number> = {
  sneaker: require("../../assets/bilder/ovan-sko.webp"),
  kanga: require("../../assets/bilder/ovan-kanga.webp"),
  stovel: require("../../assets/bilder/ovan-stovel.webp"),
  gummistovel: require("../../assets/bilder/ovan-gummistovel.webp"),
  loafer: require("../../assets/bilder/ovan-loafer.webp"),
  finsko: require("../../assets/bilder/ovan-finsko.webp"),
  ballerina: require("../../assets/bilder/ovan-ballerina.webp"),
  pump: require("../../assets/bilder/ovan-pump.webp"),
  lopsko: require("../../assets/bilder/ovan-lopsko.webp"),
  sandal: require("../../assets/bilder/ovan-sandal.webp"),
  toffla: require("../../assets/bilder/ovan-toffla.webp"),
};

/** Snöret efter varje steg, som genomskinliga lager ovanpå scener.snorning. Görs med npm run snorning. */
export const snoren: Record<Snorningsnamn, readonly number[]> = {
  halen: [require("../../assets/snorning/halen-1.webp"), require("../../assets/snorning/halen-2.webp"), require("../../assets/snorning/halen-3.webp"), require("../../assets/snorning/halen-4.webp")],
  vrist: [require("../../assets/snorning/vrist-1.webp"), require("../../assets/snorning/vrist-2.webp"), require("../../assets/snorning/vrist-3.webp"), require("../../assets/snorning/vrist-4.webp")],
  rak: [require("../../assets/snorning/rak-1.webp"), require("../../assets/snorning/rak-2.webp"), require("../../assets/snorning/rak-3.webp"), require("../../assets/snorning/rak-4.webp")],
  framfot: [require("../../assets/snorning/framfot-1.webp"), require("../../assets/snorning/framfot-2.webp"), require("../../assets/snorning/framfot-3.webp")],
  stortan: [require("../../assets/snorning/stortan-1.webp"), require("../../assets/snorning/stortan-2.webp"), require("../../assets/snorning/stortan-3.webp"), require("../../assets/snorning/stortan-4.webp")],
  vanlig: [require("../../assets/snorning/vanlig-1.webp"), require("../../assets/snorning/vanlig-2.webp"), require("../../assets/snorning/vanlig-3.webp")],
};

/** Upp till den här bredden på skärmen räcker den lilla bilden. */
const LITEN = 200;

/* Provas appen mot den egna datorn hämtas leverantörens foton genom sajten, precis som i webbläsaren. Provbutikens foton finns bara där. */
const egenDator = /^http:\/\/(localhost|10\.0\.2\.2)(:|$)/.test(adress ?? "");
const genomSajten = (vag: string, px: number) => `${adress}/_next/image?url=${encodeURIComponent(vag)}&w=${[320, 640, 828, 1080, 1290].find((b) => b >= px) ?? 1290}&q=86`;

/** Bilden för en väg ur skodatan: inbyggd om den finns i appen, annars från sajten eller Shopify. Bredden är rutans, i punkter. */
export function bild(vag: string, bredd?: number): number | ImageSource | null {
  if (!vag) return null;
  const namn = vag.replace(/^\/bilder\//, "").replace(/\.webp$/, "");
  const inbyggd = (bredd !== undefined && bredd <= LITEN ? inbyggda[`${namn}-liten`] : undefined) ?? inbyggda[namn];
  if (inbyggd !== undefined) return inbyggd;
  if (/^https:\/\//.test(vag) && egenDator) return { uri: genomSajten(vag, (bredd ?? 480) * PixelRatio.get()) };
  if (/^https:\/\//.test(vag)) return { uri: bredd === undefined ? vag : iBredd(vag, bredd * PixelRatio.get()) };
  return adress ? { uri: `${adress}${vag}` } : null;
}
