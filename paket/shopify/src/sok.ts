import { harSnoren, iAndraLander } from "@kardua/passform";
import { gaBredvid, tolkaArende, type Arende } from "./arende";
import { finnPlagg, grad, type Plagg } from "./matcha";
import type { Fargnyckel, Kategori, Materialnyckel, Sko, Underlag, Vader } from "./typer";

/** Det kunder ber om som butiken aldrig har haft. Då säger vi det, i stället för att låta som om det är slut. */
export type Okandsort = "barn";
export type Okandfarg = "gul" | "rosa" | "orange" | "lila" | "silver" | "guld";

/** Sökningen som förstår hela meningar. Körs utan AI, så den fungerar alltid och kostar inget. */
export interface Fraga {
  kategori: Kategori[];
  farg: Fargnyckel[];
  inteFarg: Fargnyckel[];
  material: Materialnyckel[];
  underlag: Underlag[];
  vader: Vader[];
  last: Sko["last"][];
  storlek: number | null;
  minPris: number | null;
  maxPris: number | null;
  maxKlack: number | null;
  /** Fint tillfälle, som ett bröllop eller en middag. */
  fint: boolean;
  /** Till jobbet eller kontoret. Påverkar bara ordningen: det kan vara vilken sko som helst utom tofflor. */
  jobb: boolean;
  /** Kunden vill se det billigaste först. */
  billigast: boolean;
  /** Går att ta på utan att knyta. */
  snorlos: boolean;
  /** Inget läder och ingen mocka. */
  vegan: boolean;
  /** Ska gå att stå eller gå i hela dagen. Vi har inget betyg på det, så det blir låg klack och mjuka sorter först. */
  bekvam: boolean;
  /** Dam eller herr. Skorna är inte uppdelade så, och då säger vi det. */
  damherr: boolean;
  /** Ska inte halka på is. Greppet står inte i uppgifterna, så det lovas aldrig. */
  halkfri: boolean;
  /** Skog och stig. Skon ska klara mer än asfalt. */
  skog: boolean;
  /** Plagget skorna ska gå till. "Till marinblå kostym" betyder inte marinblå skor. */
  plagg: Plagg | null;
  okandSort: Okandsort | null;
  okandFarg: Okandfarg | null;
  /** Ord som kan vara namnet på en sko. */
  ord: string[];
  /** Hela frågan ord för ord, så att ett namn med flera ord går att känna igen. */
  fras: string[];
  tom: boolean;
}

export type Skal =
  | { typ: "farg"; varde: Fargnyckel }
  | { typ: "underlag"; varde: Underlag }
  | { typ: "vader"; varde: Vader }
  | { typ: "last"; varde: NonNullable<Sko["last"]> }
  | { typ: "klack"; varde: number }
  | { typ: "pris"; varde: number }
  | { typ: "fint" }
  | { typ: "snorlos" }
  | { typ: "utanLader" }
  | { typ: "plagg"; varde: Plagg }
  | { typ: "namn"; varde: string };

export interface Traff { sko: Sko; betyg: number; skal: Skal[] }

export const tomFraga = (): Fraga => ({ kategori: [], farg: [], inteFarg: [], material: [], underlag: [], vader: [], last: [], storlek: null, minPris: null, maxPris: null, maxKlack: null, fint: false, jobb: false, billigast: false, snorlos: false, vegan: false, bekvam: false, damherr: false, halkfri: false, skog: false, plagg: null, okandSort: null, okandFarg: null, ord: [], fras: [], tom: true });

const vik = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ø/g, "o").replace(/æ/g, "a");

type Faltnamn = "kategori" | "farg" | "material" | "underlag" | "vader" | "last";
const lexikon: [Faltnamn, string, string][] = [
  ["kategori", "sneakers", "sneaker sneakers sneakern sneakersen gympasko gympaskor gympadojor trainers"],
  ["kategori", "kangor", "kanga kangor kangan kangorna boots boot chukka vinterskor vinterskon vandringskanga vandra vandring vandringsskor skogen skog lera lerigt hiking hike forest woods mud muddy"],
  ["kategori", "stovlar", "stovel stovlar stoveln stovlarna stovlett stovletter boots boot chelsea wellies wellingtons wellington"],
  ["kategori", "finskor", "finsko finskor finskorna kostymsko kostymskor oxford oxfords oxfordskor derby derbys derbyskor brogue brogues snorskor"],
  ["kategori", "sandaler", "sandal sandaler sandalen sandalerna sandals flipflop flipflops"],
  ["kategori", "tofflor", "toffla tofflor tofflan tofflorna innetofflor slipper slippers clog clogs traskor trasko inneskor innesko hemmaskor"],
  ["kategori", "ballerinor", "ballerina ballerinor ballerinan flats"],
  ["kategori", "loafers", "loafer loafers"],
  ["kategori", "pumps", "pumps klackskor hogklackat heels"],
  ["kategori", "lopskor", "lopsko lopskor joggingskor joggingsko running springa lopning jogga traningsskor traningssko gymskor"],
  ["farg", "vit", "vit vita vitt white kritvit"],
  ["farg", "svart", "svart svarta black"],
  ["farg", "marin", "marin marinbla marinblaa marinblatt bla blaa blatt navy blue morkbla morkblatt"],
  ["farg", "brun", "brun bruna brunt brown morkbrun morkbruna morkbrunt"],
  /* Konjak är också brunt. Den som skriver mörkbrun menar bara det. */
  ["farg", "konjak", "brun bruna brunt brown"],
  ["farg", "konjak", "konjak konjaksfargad konjaksfargade cognac tan ljusbrun ljusbruna"],
  ["farg", "vinrod", "vinrod vinroda vinrott rod roda rott red burgundy bordeaux"],
  ["farg", "gra", "gra graa gratt grey gray"],
  ["farg", "gron", "gron grona gront green olivgron olivgront morkgron morkgrona morkgront"],
  ["farg", "beige", "beige beiga sandfargad sandfargade sand"],
  /* "Något mörkt" är flera färger på en gång. */
  ["farg", "svart", "mork morka morkt dark"],
  ["farg", "marin", "mork morka morkt dark"],
  ["farg", "brun", "mork morka morkt dark"],
  ["farg", "vit", "ljus ljusa ljust light"],
  ["farg", "beige", "ljus ljusa ljust light"],
  ["farg", "gra", "ljus ljusa ljust light"],
  ["material", "lader", "lader skinn laderskor leather skinnskor"],
  ["material", "mocka", "mocka mockaskor suede"],
  ["material", "textil", "textil tyg canvas filt felt ull wool"],
  ["material", "gummi", "gummi rubber wellies wellingtons wellington"],
  ["underlag", "gras", "gras graset grasmatta grass lawn park tradgard garden tradgardsfest"],
  ["vader", "regn", "lera lerigt mud muddy"],
  ["underlag", "kullersten", "kullersten gatsten cobble cobblestone cobblestones"],
  ["underlag", "sno", "sno snon snow halka isigt isiga glashalka icy vinter vintern winter"],
  ["underlag", "gata", "asfalt gata stan staden stad street city promenad promenader walking"],
  ["underlag", "inne", "inne inomhus kontor kontoret office indoors dansa dansgolv jobbet jobb"],
  ["vader", "regn", "regn regnar regnet regnigt rain rainy vatten blott vattentat vattentata waterproof host hosten autumn"],
  ["vader", "slask", "slask slaskigt slush slushy november"],
  ["vader", "minusgrader", "minusgrader kallt kallaste kyla kylan cold freezing varma varm fodrade fodrad fodrat lined vinter vintern winter fryser januari februari"],
  ["vader", "varme", "varmt varme sommar sommaren summer juni juli augusti june july august hot"],
  ["last", "bred", "bred breda brett wide"],
  ["last", "smal", "smal smala smalt narrow slim"],
];
const uppslag = new Map<string, [Faltnamn, string][]>();
for (const [falt, varde, ord] of lexikon) for (const o of ord.split(" ")) uppslag.set(o, [...(uppslag.get(o) ?? []), [falt, varde]]);

const fina = new Set("brollop brollopet brollopsfest wedding fest festen party middag middagen dinner dejt krog teater opera julfest julbord nyarsfest jubileum dop student studenten examen konfirmation begravning begravningen funeral minnesstund intervju finare kostym suit klanning dress dressier".split(" "));
/* Till en begravning är svart det säkra valet, så den färgen föreslås först. */
const sorg = new Set("begravning begravningen funeral minnesstund".split(" "));
const billiga = new Set("billig billiga billigt billigare billigast billigaste prisvard prisvarda cheap cheaper cheapest affordable budget".split(" "));
const okandaFarger: Record<Okandfarg, string> = { gul: "gul gula gult yellow", rosa: "rosa pink", orange: "orange oranga", lila: "lila purple violett", silver: "silver silverfargad silverfargade silvriga", guld: "guld guldfargad guldfargade gyllene gold golden" };
const okandFargAv = new Map(Object.entries(okandaFarger).flatMap(([f, ord]) => ord.split(" ").map((o) => [o, f as Okandfarg] as const)));
const okandaSorter: [Okandsort, RegExp][] = [
  ["barn", /\bbarn(?:sko|kang|stov|storlek|sneak)\w*|\b(?:till|for|at) (?:ett |mitt |mina |vara )?barn(?:en)?\b|\b(?:kids?|child|childrens?|children|toddlers?|baby|bebis\w*)\b/],
];
/* Sorter som skrivs med flera ord, eller där ordet säger både sort och material. */
const fleraOrd: [Kategori, RegExp, Materialnyckel?][] = [
  ["stovlar", /\b(?:gummistov\w*|rubber boots?|rain ?boots?)\b/, "gummi"],
  ["stovlar", /\bchelsea ?boots?\b/],
  ["kangor", /\b(?:chukka|desert) ?boots?\b/],
  ["finskor", /\b(?:dress|formal) shoes?\b/],
  ["sandaler", /\bflip ?flops?\b/],
  ["tofflor", /\b(?:house|indoor) (?:shoes?|slippers?)\b/],
];
const konen = new Set("dam dams damer herr herrs herrar women womens ladies mens".split(" "));
const nekande = new Set("inte ej inga ingen utan aldrig not no without icke".split(" "));
/* Vanliga ord som ligger nära ett ord i lexikonet och annars skulle läsas som stavfel. */
const vanliga = new Set("skorna skor sko shoes shoe och for till med som jag vill ha en ett den det de som ar bra kan min mina mitt nagot nagon alla allt under over mellan max minst kronor kr sek storlek size inte utan letar efter behover passar passa ska gar vara var hos ute dag dagar aret resa jobb varje mycket lite plats black skona skont latt latta hela ganga personer something for with that the and want need looking wear all day samma men same but billigare cheaper klara handle they should bit herr herrar herrskor herrsko dam damer damskor damsko men mens women womens man kvinna husband wife what your where how have are you does".split(" "));

/** Hur många bokstäver som skiljer, avbryter vid mer än max. */
function avstand(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let forra = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const rad = [i];
    for (let j = 1; j <= b.length; j++) rad[j] = Math.min(forra[j]! + 1, rad[j - 1]! + 1, forra[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (Math.min(...rad) > max) return max + 1;
    forra = rad;
  }
  return forra[b.length]!;
}

function sla(ord: string): [Faltnamn, string][] {
  const direkt = uppslag.get(ord);
  if (direkt) return direkt;
  if (ord.length < 5 || vanliga.has(ord) || fina.has(ord)) return [];
  const max = ord.length >= 8 ? 2 : 1;
  let bast: [Faltnamn, string][] = [];
  let kortast = max + 1;
  for (const [nyckel, v] of uppslag) {
    if (nyckel.length < 5 || nyckel[0] !== ord[0]) continue;
    const d = avstand(ord, nyckel, max);
    if (d < kortast) { bast = v; kortast = d; }
  }
  return bast;
}

/** "Regnskor" är regn och skor. Delas bara när den första delen är ett ord vi kan. */
function dela(ord: string): string[] {
  if (uppslag.has(ord) || fina.has(ord) || konen.has(ord)) return [ord];
  const m = ord.match(/^(.{3,}?)(s?)(skor|skorna|sko|skon|kangor|kanga|stovlar|stovel|sneakers)$/);
  const forst = m && [m[1]!, m[1]! + m[2]!].find((o) => uppslag.has(o) || fina.has(o) || konen.has(o));
  if (forst) return [forst, m[3]!];
  /* "Sommarbröllop" är sommar och bröllop. Båda delarna måste vara ord vi kan, annars rörs ordet inte. */
  const kan = (o: string) => o.length >= 4 && (uppslag.has(o) || fina.has(o));
  for (let i = 4; i <= ord.length - 4; i++) {
    const a = ord.slice(0, i), b = ord.slice(i);
    if (kan(b) && (kan(a) || (a.endsWith("s") && kan(a.slice(0, -1))))) return [kan(a) ? a : a.slice(0, -1), b];
  }
  return [ord];
}

/* Skons namn. Leverantörernas namn är ofta långa: märket, modellen, färgen och sorten på en gång. */
const bitar = (s: string) => vik(s.normalize("NFKD")).split(/[^a-z0-9]+/).filter(Boolean);
/** Ord som betyder något annat än ett namn: färger, sorter, storlekar och vanliga ord. */
const kant = (o: string) => uppslag.has(o) || vanliga.has(o) || fina.has(o) || konen.has(o) || nekande.has(o) || billiga.has(o) || okandFargAv.has(o) || /^\d{1,2}$/.test(o);
interface Namn { ord: string[]; rad: string; ihop: string; marke: string | null }
const namnen = new WeakMap<Sko, Namn>();
function namnet(s: Sko): Namn {
  let n = namnen.get(s);
  if (!n) {
    const ord = bitar(s.namn), marke = bitar(s.leverantor);
    namnen.set(s, (n = { ord, rad: ` ${ord.join(" ")} `, ihop: ord.join(""), marke: marke.some((o) => !kant(o)) && marke.join("").length > 2 ? ` ${marke.join(" ")} ` : null }));
  }
  return n;
}
/** Ord som står i många namn, som "rubber sole" eller "restock", säger inte vilken sko det är. */
const utslitna = new WeakMap<readonly Sko[], Set<string>>();
function utslitet(skor: readonly Sko[]): Set<string> {
  let ut = utslitna.get(skor);
  if (!ut) {
    const antal = new Map<string, number>();
    for (const s of skor) for (const o of new Set(namnet(s).ord)) antal.set(o, (antal.get(o) ?? 0) + 1);
    utslitna.set(skor, (ut = new Set([...antal].filter(([, n]) => n > Math.max(8, skor.length * 0.1)).map(([o]) => o))));
  }
  return ut;
}
/** Hur säkert kunden menar just den här skon. 0: inte alls. Från 25 står hela namnet, eller en hel del av det, i frågan. */
function namnbetyg(f: Fraga, n: Namn, utslitna: ReadonlySet<string>): number {
  if (!f.fras.length) return 0;
  const fras = ` ${f.fras.join(" ")} `, ihop = f.fras.join("");
  if (n.ord.some((o) => !kant(o)) && fras.includes(n.rad)) return fras === n.rad ? 60 : 30 + n.ord.length;
  const egna = f.fras.filter((o) => !kant(o));
  if (egna.some((o) => !utslitna.has(o)) && (n.rad.includes(fras) || (ihop.length > 3 && n.ihop.startsWith(ihop)))) return 25;
  const ord = n.ord.filter((o) => !kant(o) && !utslitna.has(o) && !n.marke?.includes(` ${o} `));
  const traffar = egna.filter((o) => o.length > 1 && (ord.includes(o) || (o.length > 3 && ord.some((x) => x.startsWith(o))))).length || (f.ord.some((o) => o.length > 4 && ord.some((x) => avstand(o, x, 1) <= 1)) ? 1 : 0);
  return traffar ? 19 + traffar : 0;
}

const TAL = "(\\d{1,2}[ .,\\u00a0\\u202f]\\d{3}|\\d{3,5})";
const tal = (s: string) => Number(s.replace(/[^\d]/g, ""));

export function tolkaFraga(text: string): Fraga {
  const f = tomFraga();
  const till = finnPlagg(text.slice(0, 400));
  let rest = till ? till.rest : vik(text.slice(0, 400));
  if (till) { f.plagg = till.plagg; f.fint = till.klatt; }
  const ta = (monster: RegExp, gor: (m: RegExpMatchArray) => void) => {
    const m = rest.match(monster);
    if (!m) return;
    gor(m);
    rest = rest.replace(m[0], " ");
  };

  ta(new RegExp(`(?:mellan|between)\\s+${TAL}\\s*(?:och|-|and)\\s*${TAL}`), (m) => { f.minPris = tal(m[1]!); f.maxPris = tal(m[2]!); });
  /* "Billigare än 1 495" ska aldrig ge skon som kostar 1 495. */
  ta(new RegExp(`(?:billigare an|mindre an|less than|cheaper than)\\s*(?:sek|kr)?\\s*${TAL}`), (m) => { f.maxPris = tal(m[1]!) - 1; });
  ta(new RegExp(`(?:under|max|hogst|upp till|below|up to)\\s*(?:sek|kr)?\\s*${TAL}`), (m) => { const pris = tal(m[1]!); f.maxPris = f.maxPris === null ? pris : Math.min(f.maxPris, pris); });
  ta(new RegExp(`(?:over|minst|mer an|above|more than|at least)\\s*${TAL}`), (m) => { f.minPris = tal(m[1]!); });
  if (f.maxPris === null && f.minPris === null) ta(new RegExp(`${TAL}\\s*(?:kr|kronor|sek|:-)`), (m) => { f.maxPris = tal(m[1]!); });

  /* "Dark brown" är en färg, inte "något mörkt" och brunt. */
  rest = rest.replace(/\bdark (brown|blue|green|red|gr[ae]y)\b/g, (_, f: string) => (f === "brown" ? "morkbrun" : f));
  for (const [sort, m] of okandaSorter) if (f.okandSort === null) ta(m, () => { f.okandSort = sort; });
  for (const [sort, m, material] of fleraOrd) ta(m, () => {
    if (!f.kategori.includes(sort)) f.kategori.push(sort);
    if (material && !f.material.includes(material)) f.material.push(material);
  });
  /* "Is" är vatten på svenska men ett vanligt ord på engelska. Det räknas bara när orden runt om är svenska. */
  ta(/\b(?:pa|och|eller|blank|hal) is\b/, () => { f.underlag.push("sno"); });
  /* "Warm boots" är för kyla, "warm weather" är värme. */
  ta(/\bwarm(?:er)? (?:weather|days?|climates?|summers?|evenings?)\b|\b(?:is|gets|when) warm\b/, () => { f.vader.push("varme"); });
  /* "Varma stövlar" är för kyla, "varma dagar" är sommar. */
  ta(/\bvarm(?:a|t|are)? (?:sommar)?(?:dag(?:ar)?|kvall(?:ar)?|vader|klimat|sommar|sommrar)\b/, () => { f.vader.push("varme"); });
  ta(/\bwarm\b/, () => { f.vader.push("minusgrader"); });

  /* "Utan snören" är ett eget krav, inte ett nej till något i lexikonet. */
  ta(/\b(?:utan|inga|slippa|slipper|no|without)\s+(?:att\s+)?(?:snor\w*|knyta\w*|laces?|lacing|tying)\b|\b(?:snorlosa?|lace.?less|slip.?ons?)\b|\b(?:kliva|glida|slip)\s+(?:rakt\s+|direkt\s+)?(?:i|into|on)\b/, () => { f.snorlos = true; });
  f.skog = /\b(?:vandr\w*|skog\w*|svamp\w*|hik(?:e|es|ing)|forests?|woods|mushroom\w*)\b/.test(rest);
  ta(/\bvegan\w*\b|\bdjurfri\w*\b|\b(?:utan|inget|no|without)\s+(?:lader|skinn|leather)\b|\banimal.free\b/, () => { f.vegan = true; });
  ta(/\b(?:bekvam\w*|comfortable|comfy)\b|\b(?:sta|star|staende|stand|standing|ga|gar|gaende|walking|walk)\b(?:\s+\w+){0,3}\s+(?:hela dagen|hela dagarna|dagarna i anda|lange|lang tid|all day|long hours|hours)\b|\bon my feet\b|\bpa fotterna\b/, () => { f.bekvam = true; });

  ta(/\bhalk(?:fri|saker)\w*\b|\bbroddar\w*\b|\b(?:non.?slip|slip.resistant|anti.?slip)\b/, () => { f.halkfri = true; if (!f.underlag.includes("sno")) f.underlag.push("sno"); });

  /* Brittiska och amerikanska storlekar. USA räknas som herr om inget annat sägs. */
  ta(/\b(uk|us)\s*(?:size\s*)?(\d{1,2}(?:[.,]5)?)\b|\b(\d{1,2}(?:[.,]5)?)\s*(uk|us)\b/, (m) => {
    const land = m[1] ?? m[4];
    const n = Number((m[2] ?? m[3])!.replace(",", "."));
    const falt = land === "uk" ? "uk" : /\b(?:dam\w*|women\w*|ladies)\b/.test(rest) ? "usDam" : "usHerr";
    f.storlek = Array.from({ length: 25 }, (_, i) => 36 + i / 2).find((eu) => iAndraLander(eu)[falt] === n) ?? null;
  });

  const storlek = (s: string) => { const n = Number(s.replace(",", ".")); if (n >= 34 && n <= 50) f.storlek = n; };
  ta(/(?:storlek|stl|strl|size|eu)\s*(\d{2}(?:[.,]5)?)/, (m) => storlek(m[1]!));
  if (f.storlek === null) ta(/(?:^|\s)(?:i|in)\s+(3[4-9]|4\d|50)(?:[.,](5))?(?=\s|$|[.!?])/, (m) => storlek(m[2] ? `${m[1]}.5` : m[1]!));

  ta(/(?:utan|inte ut i|ingen|inga|slippa|hatar|no|without|can.?t stand|flat)\s+(?:hog\s+|high\s+)?(?:klack(?:ar)?|heels?)/, () => { f.maxKlack = 30; });
  ta(/(?:lag|laga|low)\s+(?:klack|heels?)|\bplatta?\b/, () => { f.maxKlack = 40; });

  f.fras = bitar(text.slice(0, 400));
  const ord = rest.split(/[^a-z0-9]+/).filter(Boolean).flatMap(dela);
  ord.forEach((o, i) => {
    if (sorg.has(o) && !f.farg.includes("svart")) f.farg.push("svart");
    if (fina.has(o)) { f.fint = true; return; }
    if (billiga.has(o)) { f.billigast = true; return; }
    if (konen.has(o)) { f.damherr = true; return; }
    const okand = okandFargAv.get(o);
    if (okand) { if (!nekande.has(ord[i - 1] ?? "")) f.okandFarg ??= okand; return; }
    const nej = nekande.has(ord[i - 1] ?? "") || nekande.has(ord[i - 2] ?? "");
    const traffar = sla(o);
    for (const [falt, varde] of traffar) {
      if (nej) { if (falt === "farg") f.inteFarg.push(varde as Fargnyckel); continue; }
      const lista = f[falt] as string[];
      if (!lista.includes(varde)) lista.push(varde);
    }
    if (!traffar.length && o.length > 2 && !vanliga.has(o) && !nekande.has(o)) f.ord.push(o);
  });
  /* "Vinter" betyder snö och minusgrader, men bara om inget mer exakt står där. */
  f.jobb = /\bkontor|\bjobbet\b|\bjobb\b|\boffice\b/.test(vik(text.slice(0, 400)));
  f.tom = !(f.kategori.length || f.plagg || f.farg.length || f.inteFarg.length || f.material.length || f.underlag.length || f.vader.length || f.last.length || f.storlek || f.minPris || f.maxPris || f.maxKlack || f.fint || f.billigast || f.snorlos || f.vegan || f.bekvam || f.damherr || f.skog || f.okandSort || f.okandFarg);
  return f;
}

const samma = /\b(samma|liknande|same|similar)\b/;
const motsats: Partial<Record<Vader, Vader[]>> = { varme: ["minusgrader", "slask"], minusgrader: ["varme"], slask: ["varme"] };

/**
 * Flera frågor efter varandra i samma samtal. En ny färg, typ eller prisgräns ersätter den gamla.
 * Underlag och väder läggs till, för skorna ska klara allt som sagts. En ny sorts sko är en ny fråga.
 */
export function tolkaSamtal(texter: readonly string[]): Fraga {
  const senast = <T>(ny: T[], gammal: T[]) => (ny.length ? ny : gammal);
  const allt = <T>(a: T[], b: T[]) => [...new Set([...a, ...b])];
  return texter.reduce((g, text) => {
    const n = tolkaFraga(text);
    const nySort = n.kategori.length > 0 && g.kategori.length > 0 && !n.kategori.some((k) => g.kategori.includes(k)) && !samma.test(vik(text));
    /* "Skor till begravning" är också en ny fråga. "De ska klara regn" är det inte. */
    const nyttTillfalle = /\b(skor|shoes)\b/.test(vik(text)) && (n.fint || n.underlag.length + n.vader.length > 0) && !samma.test(vik(text)) && !/\b(de|dem|dom|they|them|those|these|ocksa|also)\b/.test(vik(text));
    if (nySort || nyttTillfalle || g.tom) return n;
    return {
      kategori: senast(n.kategori, g.kategori),
      farg: senast(n.farg, n.okandFarg ? [] : g.farg).filter((f) => !n.inteFarg.includes(f)),
      inteFarg: allt(g.inteFarg.filter((f) => !n.farg.includes(f)), n.inteFarg),
      material: senast(n.material, g.material),
      underlag: allt(g.underlag, n.underlag),
      vader: allt(g.vader.filter((v) => !n.vader.some((x) => motsats[x]?.includes(v))), n.vader),
      last: senast(n.last, g.last),
      storlek: n.storlek ?? g.storlek,
      minPris: n.minPris ?? (n.maxPris !== null && g.minPris !== null && g.minPris > n.maxPris ? null : g.minPris),
      maxPris: n.maxPris ?? g.maxPris,
      maxKlack: n.maxKlack ?? g.maxKlack,
      fint: g.fint || n.fint,
      jobb: g.jobb || n.jobb,
      billigast: g.billigast || n.billigast,
      snorlos: g.snorlos || n.snorlos,
      vegan: g.vegan || n.vegan,
      bekvam: g.bekvam || n.bekvam,
      damherr: n.damherr,
      halkfri: g.halkfri || n.halkfri,
      skog: g.skog || n.skog,
      plagg: n.plagg ?? g.plagg,
      okandSort: n.okandSort,
      okandFarg: n.okandFarg ?? (n.farg.length ? null : g.okandFarg),
      ord: n.ord,
      fras: n.fras,
      tom: g.tom && n.tom,
    };
  }, tomFraga());
}

const iLager = (s: Sko, eu: number | null) => (eu === null ? s.storlekar.some((x) => x.iLager) : s.storlekar.some((x) => x.eu === eu && x.iLager));

/** Lästen kunden bad om, när ingen av skorna har den. */
export function saknadLast(f: Fraga, skor: readonly Sko[]): "bred" | "smal" | null {
  const vill = f.last.find((l) => l === "bred" || l === "smal");
  return vill && skor.length && !skor.some((s) => s.last === vill) ? vill : null;
}

/** Hur väl sorten passar på jobbet. Tofflor visas inte alls. */
const jobbar: Partial<Record<Kategori, number>> = { finskor: 3, loafers: 3, pumps: 2, ballerinor: 2, sneakers: 1, stovlar: 1, lopskor: -2, sandaler: -2 };
const finaSorter: ReadonlySet<Kategori> = new Set(["ballerinor", "loafers", "pumps", "finskor"]);
/** De här föreslås aldrig till en fest, hur bra de än klarar gräset. */
const aldrigFina: ReadonlySet<Kategori> = new Set(["tofflor", "lopskor"]);
const mjuka: Partial<Record<Kategori, number>> = { sneakers: 1.5, lopskor: 2, sandaler: 1, tofflor: -1 };
const djur = (m: Materialnyckel | null) => m === "lader" || m === "mocka";
const utanLader = (s: Sko) => !!s.material.ovandel && !!s.material.foder && !!s.material.yttersula && !Object.values(s.material).some(djur);
const harSkonSnoren = (s: Sko) => s.material.snoren !== null || harSnoren(s.typ);

/**
 * Skor som klarar frågans gränser, bäst först. Pris, storlek, typ och klack är gränser. Resten är önskemål.
 * slut: visa även en slutsåld sko, sist, när kunden har skrivit dess namn.
 */
export function sok(skor: readonly Sko[], f: Fraga, slut = false): Traff[] {
  const traffar: Traff[] = [];
  const slitna = utslitet(skor), fras = ` ${f.fras.join(" ")} `;
  let nagotMarke = false;
  /* Vuxenskor är inget svar till den som letar efter skor till ett barn. */
  if (f.okandSort === "barn") return [];
  for (const sko of skor) {
    const n = namnet(sko), namntraff = namnbetyg(f, n, slitna), marke = n.marke !== null && fras.includes(n.marke);
    const kvar = iLager(sko, f.storlek);
    if (!kvar && !(slut && namntraff && f.storlek === null)) continue;
    if (!namntraff && !marke && f.tom) continue;
    /* "Max 2090" kan vara skons namn och inte ett pris. */
    if (f.maxPris !== null && sko.pris.belopp > f.maxPris && !(namntraff >= 25 && n.ord.includes(String(f.maxPris)))) continue;
    if (f.minPris !== null && sko.pris.belopp < f.minPris) continue;
    if (f.maxKlack !== null && (sko.klackMm === null || sko.klackMm > f.maxKlack)) continue;
    if (sko.farg && f.inteFarg.includes(sko.farg)) continue;
    if (!namntraff && f.kategori.length && !f.kategori.includes(sko.kategori)) continue;
    if (f.snorlos && harSkonSnoren(sko)) continue;
    if (f.vegan && !utanLader(sko)) continue;
    if (f.plagg && !namntraff && (!sko.farg || grad(f.plagg, sko.farg) < 2)) continue;
    if (!namntraff && f.fint && !f.kategori.length && (aldrigFina.has(sko.kategori) || sko.material.ovandel === "gummi")) continue;
    /* Bekvämt är högst fyra centimeter klack, om kunden inte själv ber om en viss sort. */
    if (!namntraff && f.bekvam && !f.kategori.length && (sko.klackMm === null || sko.klackMm > 40)) continue;
    if (!namntraff && f.jobb && !f.kategori.length && sko.kategori === "tofflor") continue;
    /* Den som säger regn eller slask ska aldrig få en sko som inte klarar något av det. */
    if (!namntraff && f.vader.length && sko.vader.length && !f.vader.some((v) => sko.vader.includes(v))) continue;

    const skal: Skal[] = [];
    let betyg = 0;
    let missar = 0;
    if (!kvar) missar += 40;
    if (marke) { betyg += 8; nagotMarke = true; }
    if (namntraff) { betyg += namntraff; skal.push({ typ: "namn", varde: sko.namn }); }
    if (f.farg.length) { if (sko.farg && f.farg.includes(sko.farg)) { betyg += 5; skal.push({ typ: "farg", varde: sko.farg }); } else missar += 3; }
    if (f.kategori.length) betyg += 2;
    for (const u of f.underlag) if (sko.underlag.includes(u)) { betyg += 3; skal.push({ typ: "underlag", varde: u }); } else missar += 1;
    for (const v of f.vader) if (sko.vader.includes(v)) { betyg += 3; skal.push({ typ: "vader", varde: v }); } else missar += 2;
    if (f.last.length) { if (sko.last && f.last.includes(sko.last)) { betyg += 3; skal.push({ typ: "last", varde: sko.last }); } else missar += 1; }
    if (f.material.length && !(sko.material.ovandel && f.material.includes(sko.material.ovandel))) missar += 3;
    if (f.fint) { if (finaSorter.has(sko.kategori)) { betyg += 2; skal.push({ typ: "fint" }); } else if (sko.farg === "vit" || sko.farg === "svart") betyg += 1; else missar += 2; }
    if (f.jobb && !f.kategori.length) betyg += jobbar[sko.kategori] ?? 0;
    if (f.skog) { if (sko.underlag.includes("gras")) betyg += 3; else missar += 1; }
    if (f.plagg && sko.farg && grad(f.plagg, sko.farg) >= 2) { betyg += grad(f.plagg, sko.farg) * 1.5; skal.push({ typ: "plagg", varde: f.plagg }); }
    if (f.snorlos) { betyg += 2; skal.push({ typ: "snorlos" }); }
    if (f.vegan) { betyg += 2; skal.push({ typ: "utanLader" }); }
    if (f.bekvam) { betyg += 1 + (f.kategori.length ? 0 : (mjuka[sko.kategori] ?? 0)); if (sko.klackMm !== null && f.maxKlack === null) skal.push({ typ: "klack", varde: sko.klackMm }); }
    if (f.maxKlack !== null && sko.klackMm !== null) { betyg += 1; skal.push({ typ: "klack", varde: sko.klackMm }); }
    if (f.maxPris !== null) { betyg += 0.5; skal.push({ typ: "pris", varde: sko.pris.belopp }); }
    const bara = f.farg.length > 0 && !(sko.farg && f.farg.includes(sko.farg)) && !f.fint && !namntraff;
    if (bara || (!namntraff && !marke && betyg - missar <= 0 && missar > 0)) continue;
    traffar.push({ sko, betyg: betyg - missar, skal });
  }
  /* Regn och slask på samma gång: finns det skor som klarar båda visas bara de. Lästen likaså, för en bred fot får inte plats i en smal sko. */
  const bara = (lista: Traff[], ok: (s: Sko) => boolean) => { const kvar = lista.filter((t) => ok(t.sko) || t.skal.some((x) => x.typ === "namn")); return kvar.length ? kvar : lista; };
  /* Den som skriver ett märke vill se det märket. */
  const avMarket = nagotMarke ? bara(traffar, (s) => { const { marke } = namnet(s); return marke !== null && fras.includes(marke); }) : traffar;
  const klararAllt = bara(avMarket, (s) => f.vader.every((v) => s.vader.includes(v)));
  return bara(klararAllt, (s) => !f.last.length || f.last.includes(s.last)).sort((a, b) => (f.billigast ? a.sko.pris.belopp - b.sko.pris.belopp : 0) || b.betyg - a.betyg || a.sko.pris.belopp - b.sko.pris.belopp);
}

/**
 * Skorna som visas i svaret. Samma modell i flera färger tar inte alla platserna när en annan sko stämmer nästan lika bra.
 * Skiljer det mer än ett steg i betyg går det kunden bad om före omväxlingen.
 */
export function deBasta(traffar: readonly Traff[], antal = 3): Traff[] {
  const golv = (traffar[0]?.betyg ?? 0) - 1;
  const ut: Traff[] = [];
  for (const t of traffar) if (ut.length < antal && t.betyg >= golv && !ut.some((x) => x.sko.syskon.includes(t.sko.handle))) ut.push(t);
  for (const t of traffar) if (ut.length < antal && !ut.includes(t)) ut.push(t);
  return ut;
}

/** Det kunden bad om som vi inte har. Sägs alltid rakt ut, före de närmaste skorna. */
export type Brist =
  | { typ: "last"; varde: "bred" | "smal" }
  | { typ: "sort"; varde: Okandsort | Kategori }
  | { typ: "farg"; varde: Okandfarg | Fargnyckel }
  | { typ: "storlek"; varde: number }
  | { typ: "pris"; varde: number }
  /** Limmet står inte i uppgifterna, så ingen sko får kallas vegansk. */
  | { typ: "vegan" }
  | { typ: "halkfri" }
  | { typ: "damherr" };

export interface Samtal { fraga: Fraga; traffar: Traff[]; brist: Brist | null; /** Ingenting i frågan gick att läsa. */ oklar: boolean; /** Det nästa fråga bygger vidare på. */ minns: string[] }

/** Frågan säger själv vad skon ska klara eller vara. Bara storlek och pris räcker inte. */
const harAmne = (f: Fraga) => f.kategori.length + f.farg.length + f.underlag.length + f.vader.length > 0 || f.fint || f.snorlos || f.vegan || f.bekvam || f.skog || f.plagg !== null;

function finnBrist(skor: readonly Sko[], f: Fraga, traffar: Traff[]): { brist: Brist | null; traffar: Traff[] } {
  const sort = f.okandSort ?? f.kategori.find((k) => !skor.some((s) => s.kategori === k));
  if (sort) return { brist: { typ: "sort", varde: sort }, traffar };
  /* Färgen finns i butiken, men inte i den sorten. */
  if (!traffar.length && f.farg.length) {
    const andra = sok(skor, { ...f, farg: [] });
    if (andra.length) return { brist: { typ: "farg", varde: f.farg[0]! }, traffar: andra };
  }
  if (!traffar.length && f.storlek !== null && sok(skor, { ...f, storlek: null }).length) return { brist: { typ: "storlek", varde: f.storlek }, traffar };
  if (!traffar.length && f.maxPris !== null) {
    const narmast = sok(skor, { ...f, maxPris: null }).sort((a, b) => a.sko.pris.belopp - b.sko.pris.belopp)[0];
    if (narmast) return { brist: { typ: "pris", varde: f.maxPris }, traffar: [narmast] };
  }
  if (f.vegan && traffar.length) return { brist: { typ: "vegan" }, traffar };
  if (f.halkfri && traffar.length) return { brist: { typ: "halkfri" }, traffar };
  if (f.okandFarg && traffar.length) return { brist: { typ: "farg", varde: f.okandFarg }, traffar };
  const last = saknadLast(f, traffar.map((t) => t.sko));
  return { brist: last ? { typ: "last", varde: last } : f.damherr && traffar.length ? { typ: "damherr" } : null, traffar };
}

const handtag = (t: Traff[]) => t.map((x) => x.sko.handle).join();

/** Hela samtalet. Ger den nya frågan inget tillsammans med det gamla får den stå för sig själv, och en fråga utan svar glöms. */
export function samtala(skor: readonly Sko[], texter: readonly string[]): Samtal {
  let s: Samtal = { fraga: tomFraga(), traffar: [], brist: null, oklar: false, minns: [] };
  for (const text of texter) {
    let minns = [...s.minns, text];
    let fraga = tolkaSamtal(minns);
    let traffar = sok(skor, fraga);
    const ensam = tolkaFraga(text);
    /* "Samma, men i konjak" hör ihop med det förra även när priset stoppar. Då säger vi det i stället för att börja om. */
    const bunden = samma.test(vik(text)) && finnBrist(skor, fraga, traffar).brist !== null;
    if (!traffar.length && s.minns.length && harAmne(ensam) && !bunden) {
      const nya = sok(skor, ensam);
      if (nya.length) { fraga = ensam; traffar = nya; minns = [text]; }
    }
    /* Sa frågan inget nytt blir svaret detsamma som förut. Då förstod vi den inte. */
    const upprepat = ensam.tom && s.minns.length > 0 && handtag(traffar) === handtag(sok(skor, tolkaSamtal(s.minns)));
    if (upprepat) { s = { ...s, brist: null, oklar: true, traffar: [] }; continue; }
    const svar = finnBrist(skor, fraga, traffar);
    s = { fraga, ...svar, oklar: !traffar.length && ensam.tom, minns: traffar.length || (svar.brist?.typ === "pris" && harAmne(ensam)) ? minns : s.minns };
  }
  return s;
}

/** För en hel lista. Finns färgen inte i den sort kunden bad om visas sorten i andra färger, och bristFor säger varför. */
export function sokLista(skor: readonly Sko[], text: string): Sko[] {
  const f = tolkaFraga(text);
  const traffar = sok(skor, f, true);
  return (traffar.length || !f.farg.length ? traffar : sok(skor, { ...f, farg: [] }, true)).map((t) => t.sko);
}

/** Stämmer ingen sko på allt? Då släpper vi det som brukar gå att tänja på, ett krav i taget: priset, storleken, färgen. null när frågan inte handlade om en sko. */
export function sokNara(skor: readonly Sko[], text: string): Sko | null {
  const f = tolkaFraga(text);
  if (f.tom || f.okandSort || sok(skor, f).length) return null;
  const lattnader: Partial<Fraga>[] = [{ minPris: null, maxPris: null }, { storlek: null }, { minPris: null, maxPris: null, storlek: null }, { minPris: null, maxPris: null, storlek: null, farg: [], maxKlack: null }];
  for (const [i, l] of lattnader.entries()) {
    const traffar = sok(skor, { ...f, ...l });
    if (traffar.length) return (i === 0 ? [...traffar].sort((a, b) => a.sko.pris.belopp - b.sko.pris.belopp) : traffar)[0]!.sko;
  }
  return null;
}

/** För en hel lista: sorten, färgen eller lästen som saknas. Pris och storlek har egna filter där. */
export function bristFor(alla: readonly Sko[], text: string, visas: readonly Sko[]): Brist | null {
  if (!text.trim()) return null;
  const { brist, fraga } = samtala(alla, [text]);
  if (brist?.typ === "sort" || ((brist?.typ === "vegan" || brist?.typ === "halkfri" || brist?.typ === "damherr") && visas.length) || (brist?.typ === "farg" && visas.length)) return brist;
  const last = saknadLast(fraga, visas);
  return last && { typ: "last", varde: last };
}

/** Den praktiska frågan, om det finns en. ensam betyder att inga skor ska visas bredvid svaret. */
export function finnArende(text: string): { arende: Arende; ensam: boolean } | null {
  const arende = tolkaArende(text);
  return arende && { arende, ensam: !(gaBredvid.has(arende) && harAmne(tolkaFraga(text))) };
}
