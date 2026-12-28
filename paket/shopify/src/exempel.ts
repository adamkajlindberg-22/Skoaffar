import { inreMatt, type Last, type Skotyp } from "@kardua/passform";
import type { Fargnyckel, Flertext, Friform, Kategori, Materialnyckel, Helsko, Sko, Storlek, Underlag, Vader, Vardvara } from "./typer";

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
  /** Läder om inget annat står. */
  ovandel?: Materialnyckel;
  foder?: Materialnyckel;
  yttersula: Materialnyckel;
  snoren: Materialnyckel | null;
  underlag: Underlag[];
  vader: Vader[];
  klackMm: number;
  dagar: readonly [number, number];
  skovard: string[];
  syskon: string[];
  /** Fotad på skoväggen. Då finns kortet och den friställda skon i den här formen, men varken 3D, röntgen, par eller närbilder. */
  vagg?: Friform;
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
  /* Resten av väggen: en eller ett par skor av varje sort, så att det syns hur bred butiken är. */
  {
    handle: "alle", namn: "Allé", kategori: "stovlar", typ: "stovel", last: "normal", farg: "konjak",
    rubrik: { sv: "Stövel i konjaksfärgat läder, normal läst", en: "Cognac leather boot, regular last" },
    alt: { sv: "Hög stövel i konjaksfärgat läder med låg klack och ögla upptill", en: "Tall cognac leather boot with a low heel and a pull tab" },
    beskrivning: { sv: "Skaftet slutar mitt på vaden. En ögla att dra i, inga snören, inget blixtlås.", en: "The shaft stops mid-calf. A tab to pull on, no laces, no zip." },
    pris: 2499, fran: 36, till: 43, matt42: 280, bredd42: 99, ovandel: "lader", foder: "lader", yttersula: "gummi", snoren: null,
    underlag: ["gata", "kullersten", "inne"], vader: ["torrt", "regn"], klackMm: 32, dagar: [8, 12], skovard: ["kram", "impregnering"], syskon: [], vagg: "skaft",
  },
  {
    handle: "station", namn: "Station", kategori: "stovlar", typ: "stovel", last: "smal", farg: "svart",
    rubrik: { sv: "Chelseaboots i svart läder, smal läst", en: "Black leather Chelsea boot, narrow last" },
    alt: { sv: "Svart chelseaboot med resår på sidan och öglor fram och bak", en: "Black Chelsea boot with elastic sides and pull loops" },
    beskrivning: { sv: "På och av utan att knyta. Resåren ger med sig över vristen.", en: "On and off without tying. The elastic gives over the instep." },
    pris: 1899, fran: 36, till: 46, matt42: 281, bredd42: 96, ovandel: "lader", foder: "lader", yttersula: "gummi", snoren: null,
    underlag: ["gata", "kullersten", "inne"], vader: ["torrt", "regn"], klackMm: 30, dagar: [6, 10], skovard: ["kram", "impregnering"], syskon: [], vagg: "hel",
  },
  {
    handle: "pol", namn: "Pöl", kategori: "stovlar", typ: "stovel", last: "bred", farg: "gron",
    rubrik: { sv: "Gummistövel i mörkgrönt, bred läst", en: "Dark green rubber boot, wide last" },
    alt: { sv: "Mörkgrön gummistövel med räfflad sula och spänne upptill", en: "Dark green rubber boot with a ridged sole and a strap at the top" },
    beskrivning: { sv: "Naturgummi hela vägen upp. Plats för en tjock strumpa.", en: "Natural rubber all the way up. Room for a thick sock." },
    pris: 799, fran: 36, till: 47, matt42: 282, bredd42: 106, ovandel: "gummi", foder: "textil", yttersula: "gummi", snoren: null,
    underlag: ["gras", "gata", "kullersten"], vader: ["regn", "slask"], klackMm: 26, dagar: [6, 10], skovard: [], syskon: [], vagg: "skaft",
  },
  {
    handle: "stig", namn: "Stig", kategori: "kangor", typ: "kanga", last: "bred", farg: "brun",
    rubrik: { sv: "Vandringskänga i mörkbrun nubuck, bred läst", en: "Dark brown nubuck hiking boot, wide last" },
    alt: { sv: "Mörkbrun vandringskänga med grov sula och krokar för snörena", en: "Dark brown hiking boot with a chunky sole and lace hooks" },
    beskrivning: { sv: "Hög runt fotleden och styv under foten. Gjord för stig, rot och lera.", en: "High around the ankle and stiff underfoot. Made for trails, roots and mud." },
    pris: 1999, fran: 37, till: 48, matt42: 281, bredd42: 106, ovandel: "lader", foder: "textil", yttersula: "gummi", snoren: "textil",
    underlag: ["gras", "sno", "kullersten"], vader: ["regn", "slask", "minusgrader"], klackMm: 38, dagar: [8, 12], skovard: ["impregnering", "borste"], syskon: [], vagg: "hel",
  },
  {
    handle: "grus", namn: "Grus", kategori: "kangor", typ: "kanga", last: "normal", farg: "beige",
    rubrik: { sv: "Låg känga i sandfärgad mocka, normal läst", en: "Sand suede chukka boot, regular last" },
    alt: { sv: "Låg sandfärgad mockakänga med två par snörhål", en: "Low sand suede boot with two pairs of eyelets" },
    beskrivning: { sv: "Två snörhål och mjuk mocka. Går till jeans, chinos och torra dagar.", en: "Two eyelets and soft suede. Works with jeans, chinos and dry days." },
    pris: 1299, fran: 38, till: 47, matt42: 281, bredd42: 101, ovandel: "mocka", foder: "lader", yttersula: "gummi", snoren: "textil",
    underlag: ["gata", "kullersten", "inne"], vader: ["torrt", "varme"], klackMm: 24, dagar: [6, 10], skovard: ["borste", "impregnering"], syskon: [], vagg: "hel",
  },
  {
    handle: "varv", namn: "Varv", kategori: "lopskor", typ: "lopsko", last: "normal", farg: "gra",
    rubrik: { sv: "Löpsko i ljusgrå stickad väv, normal läst", en: "Pale grey knitted running shoe, regular last" },
    alt: { sv: "Ljusgrå stickad löpsko med tjock vit sula", en: "Pale grey knitted running shoe with a thick white sole" },
    beskrivning: { sv: "Stickad ovandel som töjer sig och en tjock sula för asfalt.", en: "A knitted upper that stretches and a thick sole for tarmac." },
    pris: 1499, fran: 36, till: 48, matt42: 283, bredd42: 102, ovandel: "textil", foder: "textil", yttersula: "gummi", snoren: "textil",
    underlag: ["gata", "gras", "inne"], vader: ["torrt", "varme"], klackMm: 32, dagar: [6, 10], skovard: ["rengoring"], syskon: [], vagg: "hel",
  },
  {
    handle: "foaje", namn: "Foajé", kategori: "loafers", typ: "loafer", last: "normal", farg: "vinrod",
    rubrik: { sv: "Loafer i vinrött läder, normal läst", en: "Wine red leather loafer, regular last" },
    alt: { sv: "Vinröd loafer med rem över vristen och lädersula", en: "Wine red loafer with a strap over the instep and a leather sole" },
    beskrivning: { sv: "En rem över vristen håller den på plats. Lädersulan blir tyst efter en vecka.", en: "A strap over the instep holds it in place. The leather sole goes quiet after a week." },
    pris: 1599, fran: 38, till: 46, matt42: 280, bredd42: 100, ovandel: "lader", foder: "lader", yttersula: "lader", snoren: null,
    underlag: ["inne", "gata"], vader: ["torrt", "varme"], klackMm: 24, dagar: [8, 12], skovard: ["kram", "borste"], syskon: [], vagg: "lag",
  },
  {
    handle: "mote", namn: "Möte", kategori: "finskor", typ: "finsko", last: "normal", farg: "svart",
    rubrik: { sv: "Finsko i svart läder, normal läst", en: "Black leather derby, regular last" },
    alt: { sv: "Svart blank finsko med snören och låg klack", en: "Polished black derby with laces and a low heel" },
    beskrivning: { sv: "Öppen snörning, så den går att släppa ut över en hög vrist.", en: "Open lacing, so it can be let out over a high instep." },
    pris: 1899, fran: 39, till: 47, matt42: 281, bredd42: 100, ovandel: "lader", foder: "lader", yttersula: "gummi", snoren: "textil",
    underlag: ["inne", "gata", "kullersten"], vader: ["torrt", "regn"], klackMm: 28, dagar: [8, 12], skovard: ["kram", "borste"], syskon: [], vagg: "lag",
  },
  {
    handle: "premiar", namn: "Premiär", kategori: "pumps", typ: "pump", last: "smal", farg: "svart",
    rubrik: { sv: "Pumps i svart läder, smal läst", en: "Black leather pump, narrow last" },
    alt: { sv: "Svart pump med smal klack och spetsig tå", en: "Black pump with a slim heel and a pointed toe" },
    beskrivning: { sv: "Sju centimeter klack, mätt längst bak. Smal klack sjunker i gräs, så välj golv.", en: "A seven centimetre heel, measured at the back. A slim heel sinks into grass, so choose floors." },
    pris: 1299, fran: 35, till: 42, matt42: 279, bredd42: 91, ovandel: "lader", foder: "lader", yttersula: "lader", snoren: null,
    underlag: ["inne"], vader: ["torrt"], klackMm: 70, dagar: [6, 10], skovard: ["kram", "borste"], syskon: [], vagg: "hel",
  },
  {
    handle: "brygga", namn: "Brygga", kategori: "sandaler", typ: "sandal", last: "bred", farg: "beige",
    rubrik: { sv: "Sandal i sandfärgat läder, bred läst", en: "Sand leather sandal, wide last" },
    alt: { sv: "Sandfärgad sandal med två remmar, spännen och korksula", en: "Sand coloured sandal with two straps, buckles and a cork sole" },
    beskrivning: { sv: "Två remmar att spänna var för sig. Korken formar sig efter foten.", en: "Two straps that adjust separately. The cork takes the shape of your foot." },
    pris: 899, fran: 35, till: 46, matt42: 280, bredd42: 106, ovandel: "lader", foder: "mocka", yttersula: "gummi", snoren: null,
    underlag: ["gata", "gras"], vader: ["torrt", "varme"], klackMm: 24, dagar: [6, 10], skovard: ["borste"], syskon: [], vagg: "lag",
  },
  {
    handle: "sondag", namn: "Söndag", kategori: "tofflor", typ: "toffla", last: "bred", farg: "gra",
    rubrik: { sv: "Toffla i grå ullfilt, bred läst", en: "Grey wool felt slipper, wide last" },
    alt: { sv: "Grå toffla i ullfilt med spänne och korksula", en: "Grey wool felt slipper with a buckle and a cork sole" },
    beskrivning: { sv: "Ullfilt som andas och en sula som tål en sväng till brevlådan.", en: "Wool felt that breathes and a sole that can take a walk to the letterbox." },
    pris: 699, fran: 36, till: 46, matt42: 280, bredd42: 106, ovandel: "textil", foder: "textil", yttersula: "gummi", snoren: null,
    underlag: ["inne"], vader: ["torrt", "minusgrader"], klackMm: 24, dagar: [6, 10], skovard: ["borste"], syskon: [], vagg: "lag",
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

export const exempelskor: Helsko[] = rader.map((r) => ({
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
  material: { ovandel: r.ovandel ?? "lader", foder: r.foder ?? "lader", yttersula: r.yttersula, snoren: r.snoren },
  underlag: r.underlag,
  vader: r.vader,
  klackMm: r.klackMm,
  leveransdagar: r.dagar,
  leverantor: r.dagar[0] === 6 ? "a" : "b",
  tillverkare: null,
  ansvarigEu: null,
  skovard: r.skovard,
  syskon: r.syskon,
  /* Samma modell i flera färger delar röntgenbild. Backe och Trapp är fotade snett framifrån och har 3D i stället. */
  bilder: r.vagg
    ? { kort: `/bilder/${r.handle}.webp`, dag: `/bilder/${r.handle}.webp`, rontgen: `/bilder/${r.handle}-rontgen.webp`, par: `/bilder/${r.handle}.webp`, fri: `/bilder/${r.handle}-fri.webp`, form: r.vagg, nara: [] }
    : { kort: `/bilder/${r.handle}.webp`, dag: r.kategori === "kangor" ? `/bilder/${r.handle}.webp` : `/bilder/${r.handle}-dag.webp`, rontgen: r.kategori === "kangor" ? "" : `/bilder/${r.kategori === "sneakers" ? "omvag" : "ballerina"}-rontgen.webp`, par: `/bilder/${r.handle}-par.webp`, fri: `/bilder/${r.handle}-fri.webp`, form: r.kategori === "kangor" ? "hog" : r.kategori === "ballerinor" ? "ballerina" : "lag", nara: narbilder[r.kategori]!.map((text, i) => ({ src: `/bilder/${r.handle}-nara-${i + 1}.webp`, text })) },
  modell: r.vagg ? null : `/3d/${r.handle}.glb`,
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
