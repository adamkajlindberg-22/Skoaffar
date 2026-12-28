import { inreMatt, type Last, type Skotyp } from "@kardua/passform";
import type { Fargnyckel, Flertext, Kategori, Materialnyckel, Sko, Storlek, Underlag, Vader, Vardvara } from "./typer";

/**
 * Exempelbutiken. Namn, priser och mått är påhittade och märkta exempel: true.
 * De visas bara så länge ingen riktig Shopify-butik är kopplad och går inte att köpa.
 */

const kr = (belopp: number) => ({ belopp, valuta: "SEK" });

interface Rad {
  handle: string;
  namn: string;
  kategori: Kategori;
  typ: Skotyp;
  last: Last;
  farg: Fargnyckel;
  rubrik: Flertext;
  alt: Flertext;
  beskrivning: Flertext;
  pris: number;
  fran: number;
  till: number;
  slut?: number[];
  /** Innermått i mm för storlek 42 (skillnaden mellan storlekar är 20/3 mm). null när det saknas. */
  matt42: number | null;
  bredd42?: number;
  yttersula: Materialnyckel;
  snoren: Materialnyckel | null;
  underlag: Underlag[];
  vader: Vader[];
  klackMm: number;
  dagar: readonly [number, number];
  skovard: string[];
  syskon: string[];
}

const rader: Rad[] = [
  {
    handle: "omvag", namn: "Omväg", kategori: "sneakers", typ: "sneaker", last: "normal", farg: "konjak",
    rubrik: { sv: "Sneaker i konjaksfärgat läder, normal läst", en: "Cognac leather sneaker, regular last" },
    alt: { sv: "Konjaksfärgad sneaker med vit sula och blå snören", en: "Cognac sneaker with a white sole and blue laces" },
    beskrivning: { sv: "Låg sneaker i ett enda stycke läder runt foten. Mjuk från början, bättre efter en månad.", en: "A low sneaker with one piece of leather around the foot. Soft from the start, better after a month." },
    pris: 1299, fran: 39, till: 46, slut: [45], matt42: 280, bredd42: 101, yttersula: "gummi", snoren: "vaxad_bomull",
    underlag: ["gata", "kullersten", "inne"], vader: ["torrt", "varme"], klackMm: 28, dagar: [8, 12], skovard: ["kram", "impregnering"], syskon: ["kvarter", "sent", "kaj"],
  },
  {
    handle: "kvarter", namn: "Kvarter", kategori: "sneakers", typ: "sneaker", last: "bred", farg: "vit",
    rubrik: { sv: "Sneaker i vitt läder, bred läst", en: "White leather sneaker, wide last" },
    alt: { sv: "Vit sneaker med ljus sula och blå snören", en: "White sneaker with a pale sole and blue laces" },
    beskrivning: { sv: "Vitt läder och en bred, platt sula som inte sjunker ner i gräs.", en: "White leather and a wide, flat sole that does not sink into grass." },
    pris: 1199, fran: 36, till: 46, matt42: 279, bredd42: 105, yttersula: "gummi", snoren: "textil",
    underlag: ["gata", "gras", "inne"], vader: ["torrt", "varme"], klackMm: 26, dagar: [6, 10], skovard: ["rengoring", "impregnering"], syskon: ["omvag", "sent", "kaj"],
  },
  {
    handle: "backe", namn: "Backe", kategori: "kangor", typ: "kanga", last: "normal", farg: "brun",
    rubrik: { sv: "Känga i mörkbrunt läder, normal läst", en: "Dark brown leather boot, regular last" },
    alt: { sv: "Mörkbrun snörkänga med svart sula", en: "Dark brown lace-up boot with a black sole" },
    beskrivning: { sv: "Hög nog för slask, låg nog för kontoret. Sulan har djupt mönster och greppar på blöt sten.", en: "High enough for slush, low enough for the office. The deep tread grips on wet stone." },
    pris: 1799, fran: 38, till: 47, slut: [39], matt42: 276, bredd42: 100, yttersula: "gummi", snoren: "vaxad_bomull",
    underlag: ["gata", "kullersten", "sno", "gras"], vader: ["regn", "slask", "minusgrader"], klackMm: 34, dagar: [8, 12], skovard: ["impregnering", "kram"], syskon: ["trapp"],
  },
  {
    handle: "torg", namn: "Torg", kategori: "ballerinor", typ: "ballerina", last: "smal", farg: "vinrod",
    rubrik: { sv: "Ballerina i vinrött läder, smal läst", en: "Wine red leather ballet flat, narrow last" },
    alt: { sv: "Vinröd ballerina med tunn brun sula", en: "Wine red ballet flat with a thin brown sole" },
    beskrivning: { sv: "Ingen klack, ingen söm mot tårna. Böjer sig där foten böjer sig.", en: "No heel and no seam against the toes. It bends where the foot bends." },
    pris: 899, fran: 35, till: 42, matt42: 280, bredd42: 92, yttersula: "lader", snoren: null,
    underlag: ["inne", "gata", "gras"], vader: ["torrt", "varme"], klackMm: 9, dagar: [6, 10], skovard: ["kram", "borste"], syskon: ["vals"],
  },
  {
    handle: "sent", namn: "Sent", kategori: "sneakers", typ: "sneaker", last: "normal", farg: "svart",
    rubrik: { sv: "Sneaker i svart läder, normal läst", en: "Black leather sneaker, regular last" },
    alt: { sv: "Svart sneaker med ljus sula och blå snören", en: "Black sneaker with a pale sole and blue laces" },
    beskrivning: { sv: "Svart läder, ljus sula. Går till kostym och tål regnet hem.", en: "Black leather, pale sole. Works with a suit and handles the rain on the way home." },
    pris: 1199, fran: 39, till: 47, matt42: 280, bredd42: 100, yttersula: "gummi", snoren: "textil",
    underlag: ["gata", "kullersten", "inne"], vader: ["torrt", "regn"], klackMm: 28, dagar: [6, 10], skovard: ["kram", "borste"], syskon: ["omvag", "kvarter", "kaj"],
  },
  {
    handle: "trapp", namn: "Trapp", kategori: "kangor", typ: "kanga", last: "bred", farg: "konjak",
    rubrik: { sv: "Känga i konjaksfärgat läder, bred läst", en: "Cognac leather boot, wide last" },
    alt: { sv: "Konjaksfärgad snörkänga med svart sula", en: "Cognac lace-up boot with a black sole" },
    beskrivning: { sv: "Mjukt skaft och tjock gummisula. Skon att ta när termometern visar minus.", en: "A soft shaft and a thick rubber sole. The one to take when it is below freezing." },
    pris: 1799, fran: 38, till: 46, matt42: null, yttersula: "gummi", snoren: "vaxad_bomull",
    underlag: ["gata", "sno", "gras"], vader: ["regn", "slask", "minusgrader"], klackMm: 32, dagar: [8, 12], skovard: ["impregnering", "borste"], syskon: ["backe"],
  },
  {
    handle: "vals", namn: "Vals", kategori: "ballerinor", typ: "ballerina", last: "normal", farg: "svart",
    rubrik: { sv: "Ballerina i svart läder, normal läst", en: "Black leather ballet flat, regular last" },
    alt: { sv: "Svart ballerina med brun sula", en: "Black ballet flat with a brown sole" },
    beskrivning: { sv: "Lätt och utan klack. Går att dansa i hela kvällen.", en: "Light and without a heel. You can dance in it all evening." },
    pris: 899, fran: 35, till: 42, slut: [36], matt42: 281, bredd42: 96, yttersula: "lader", snoren: null,
    underlag: ["inne", "gata"], vader: ["torrt", "varme"], klackMm: 9, dagar: [6, 10], skovard: ["kram", "borste"], syskon: ["torg"],
  },
  {
    handle: "kaj", namn: "Kaj", kategori: "sneakers", typ: "sneaker", last: "smal", farg: "marin",
    rubrik: { sv: "Sneaker i marinblått läder, smal läst", en: "Navy leather sneaker, narrow last" },
    alt: { sv: "Marinblå sneaker med ljus sula och blå snören", en: "Navy sneaker with a pale sole and blue laces" },
    beskrivning: { sv: "Smalare än de andra över trampdynan. Ljus sula, blå snören, inget mer.", en: "Narrower than the others across the ball of the foot. Pale sole, blue laces, nothing else." },
    pris: 1199, fran: 37, till: 45, matt42: 279, bredd42: 96, yttersula: "gummi", snoren: "textil",
    underlag: ["gata", "inne"], vader: ["torrt", "varme"], klackMm: 26, dagar: [8, 12], skovard: ["kram", "rengoring"], syskon: ["omvag", "kvarter", "sent"],
  },
];

const steg = 20 / 3;
const breddsteg = 2;

function storlekar(r: Rad): Storlek[] {
  return Array.from({ length: r.till - r.fran + 1 }, (_, i) => {
    const eu = r.fran + i;
    return {
      eu,
      variantId: `exempel/${r.handle}/${eu}`,
      iLager: !r.slut?.includes(eu),
      matt: r.matt42 == null ? null : inreMatt(eu, Math.round(r.matt42 + (eu - 42) * steg), r.bredd42 ? r.bredd42 + (eu - 42) * breddsteg : null),
    };
  });
}

/** Vad närbilderna visar. Bara sådant som syns i fotot. */
const narbilder: Partial<Record<Sko["kategori"], Flertext[]>> = {
  sneakers: [
    { sv: "Tån och stygnen längs sulan.", en: "The toe and the stitching along the sole." },
    { sv: "Snörena och öljetterna.", en: "The laces and the eyelets." },
    { sv: "Hälen och den mjuka kanten runt fotleden.", en: "The heel and the soft collar around the ankle." },
  ],
  kangor: [
    { sv: "Tån, våt av regn.", en: "The toe, in the rain." },
    { sv: "Skaftet och snörningen.", en: "The shaft and the lacing." },
    { sv: "Den grova sulan och sömmen runt om.", en: "The lugged sole and the seam around it." },
  ],
  ballerinor: [
    { sv: "Rosetten och den runda tån.", en: "The bow and the round toe." },
    { sv: "Hälen och klacken.", en: "The heel, seen from the side." },
    { sv: "Sulan underifrån.", en: "The sole from below." },
  ],
};

export const exempelskor: Sko[] = rader.map((r) => ({
  id: `exempel/${r.handle}`,
  handle: r.handle,
  namn: r.namn,
  kategori: r.kategori,
  typ: r.typ,
  last: r.last,
  farg: r.farg,
  rubrik: r.rubrik,
  alt: r.alt,
  beskrivning: r.beskrivning,
  pris: kr(r.pris),
  forePris: null,
  lagstaPris30: null,
  storlekar: storlekar(r),
  material: { ovandel: "lader", foder: "lader", yttersula: r.yttersula, snoren: r.snoren },
  underlag: r.underlag,
  vader: r.vader,
  klackMm: r.klackMm,
  leveransdagar: r.dagar,
  leverantor: r.dagar[0] === 6 ? "a" : "b",
  tillverkare: null,
  ansvarigEu: null,
  skovard: r.skovard,
  syskon: r.syskon,
  /* Sneakersen är samma modell i fyra färger och delar röntgenbild. Övriga har bara foton. */
  bilder: { kort: `/bilder/${r.handle}.webp`, dag: r.kategori === "sneakers" ? `/bilder/${r.handle}-dag.webp` : `/bilder/${r.handle}.webp`, rontgen: r.kategori === "sneakers" ? "/bilder/omvag-rontgen.webp" : "", par: `/bilder/${r.handle}-par.webp`, fri: `/bilder/${r.handle}-fri.webp`, nara: narbilder[r.kategori]!.map((text, i) => ({ src: `/bilder/${r.handle}-nara-${i + 1}.webp`, text })) },
  modell: `/3d/${r.handle}.glb`,
  granser: null,
  omdomen: null,
  exempel: true,
}));

export const exempelvard: Vardvara[] = [
  {
    id: "exempel/impregnering", handle: "impregnering", variantId: "exempel/impregnering/1", pris: kr(149), exempel: true, material: ["lader", "mocka", "textil"],
    namn: { sv: "Impregnering utan fluor", en: "Fluorine-free waterproofing" },
    varfor: { sv: "Håller vatten ute i ungefär fyra veckor.", en: "Keeps water out for about four weeks." },
  },
  {
    id: "exempel/kram", handle: "kram", variantId: "exempel/kram/1", pris: kr(119), exempel: true, material: ["lader"],
    namn: { sv: "Skokräm", en: "Shoe cream" },
    varfor: { sv: "Ger lädret fett och färg tillbaka så att det inte spricker.", en: "Gives the leather its fat and colour back so it does not crack." },
  },
  {
    id: "exempel/borste", handle: "borste", variantId: "exempel/borste/1", pris: kr(189), exempel: true, material: ["lader", "mocka"],
    namn: { sv: "Tagelborste", en: "Horsehair brush" },
    varfor: { sv: "Tar bort damm och blankar utan att repa.", en: "Removes dust and polishes without scratching." },
  },
  {
    id: "exempel/rengoring", handle: "rengoring", variantId: "exempel/rengoring/1", pris: kr(129), exempel: true, material: ["lader", "textil", "gummi"],
    namn: { sv: "Rengöring för vita skor", en: "Cleaner for white shoes" },
    varfor: { sv: "Får sula och läder vita igen på fem minuter.", en: "Gets sole and leather white again in five minutes." },
  },
  {
    id: "exempel/inlagg", handle: "inlagg", variantId: "exempel/inlagg/1", pris: kr(99), exempel: true, material: [],
    namn: { sv: "Inlägg, 3 mm", en: "Insole, 3 mm" },
    varfor: { sv: "Fyller ut för den kortare foten.", en: "Fills out the shoe for the shorter foot." },
  },
];
