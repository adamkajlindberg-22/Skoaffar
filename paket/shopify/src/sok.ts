import type { Fargnyckel, Kategori, Materialnyckel, Sko, Underlag, Vader } from "./typer";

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
  /** Ord som kan vara namnet på en sko. */
  ord: string[];
  tom: boolean;
}

export type Skal =
  | { typ: "farg"; varde: Fargnyckel }
  | { typ: "underlag"; varde: Underlag }
  | { typ: "vader"; varde: Vader }
  | { typ: "last"; varde: NonNullable<Sko["last"]> }
  | { typ: "klack"; varde: number }
  | { typ: "pris"; varde: number }
  | { typ: "namn"; varde: string };

export interface Traff { sko: Sko; betyg: number; skal: Skal[] }

export const tomFraga = (): Fraga => ({ kategori: [], farg: [], inteFarg: [], material: [], underlag: [], vader: [], last: [], storlek: null, minPris: null, maxPris: null, maxKlack: null, fint: false, ord: [], tom: true });

const vik = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ø/g, "o").replace(/æ/g, "a");

type Faltnamn = "kategori" | "farg" | "material" | "underlag" | "vader" | "last";
const lexikon: [Faltnamn, string, string][] = [
  ["kategori", "sneakers", "sneaker sneakers sneakern sneakersen gympasko gympaskor gympadojor trainers"],
  ["kategori", "kangor", "kanga kangor kangan kangorna stovel stovlar boots boot vinterskor vinterskon vandringskanga"],
  ["kategori", "ballerinor", "ballerina ballerinor ballerinan flats"],
  ["kategori", "loafers", "loafer loafers"],
  ["kategori", "pumps", "pumps klackskor hogklackat heels"],
  ["kategori", "lopskor", "lopsko lopskor joggingskor joggingsko running"],
  ["farg", "vit", "vit vita vitt white kritvit"],
  ["farg", "svart", "svart svarta black"],
  ["farg", "marin", "marin marinbla marinblaa bla blaa blatt navy blue morkbla"],
  ["farg", "brun", "brun bruna brunt brown morkbrun morkbruna"],
  ["farg", "konjak", "konjak konjaksfargad konjaksfargade cognac tan ljusbrun ljusbruna"],
  ["farg", "vinrod", "vinrod vinroda vinrott rod roda rott red burgundy bordeaux"],
  /* "Något mörkt" är flera färger på en gång. */
  ["farg", "svart", "mork morka morkt dark"],
  ["farg", "marin", "mork morka morkt dark"],
  ["farg", "brun", "mork morka morkt dark"],
  ["farg", "vit", "ljus ljusa ljust light"],
  ["material", "lader", "lader skinn laderskor leather skinnskor"],
  ["material", "mocka", "mocka mockaskor suede"],
  ["material", "textil", "textil tyg canvas"],
  ["underlag", "gras", "gras grasmatta grass lawn park tradgard garden tradgardsfest"],
  ["underlag", "kullersten", "kullersten gatsten cobble cobblestone cobblestones"],
  ["underlag", "sno", "sno snow is halka isigt vinter vintern winter"],
  ["underlag", "gata", "asfalt gata stan staden stad street city promenad promenader walking"],
  ["underlag", "inne", "inne inomhus kontor kontoret office indoors dansa dansgolv jobbet jobb"],
  ["vader", "regn", "regn regnar regnet regnigt rain rainy vatten blott vattentat vattentata waterproof host hosten autumn"],
  ["vader", "slask", "slask slaskigt slush slushy november"],
  ["vader", "minusgrader", "minusgrader kallt kyla cold freezing vinter vintern winter fryser januari februari"],
  ["vader", "varme", "varmt varme sommar sommaren summer juni juli augusti june july august hot warm"],
  ["last", "bred", "bred breda brett wide"],
  ["last", "smal", "smal smala smalt narrow slim"],
];
const uppslag = new Map<string, [Faltnamn, string][]>();
for (const [falt, varde, ord] of lexikon) for (const o of ord.split(" ")) uppslag.set(o, [...(uppslag.get(o) ?? []), [falt, varde]]);

const fina = new Set("brollop brollopet brollopsfest wedding fest festen party middag middagen dinner dop student studenten examen konfirmation begravning intervju finskor finsko finare kostym suit klanning dress dressier".split(" "));
const nekande = new Set("inte ej inga ingen utan aldrig not no without icke".split(" "));
/* Vanliga ord som ligger nära ett ord i lexikonet och annars skulle läsas som stavfel. */
const vanliga = new Set("skorna skor sko shoes shoe och for till med som jag vill ha en ett den det de som ar bra kan min mina mitt nagot nagon alla allt under over mellan max minst kronor kr sek storlek size inte utan letar efter behover passar passa ska gar vara var hos ute dag dagar aret resa jobb varje mycket lite plats black skona skont latt latta hela ganga personer something for with that the and want need looking wear all day samma men same but billigare cheaper klara handle they should bit".split(" "));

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
  if (uppslag.has(ord) || fina.has(ord)) return [ord];
  const m = ord.match(/^(.{3,}?)(s?)(skor|skorna|sko|skon|kangor|kanga|stovlar|stovel|sneakers)$/);
  const forst = m && [m[1]!, m[1]! + m[2]!].find((o) => uppslag.has(o) || fina.has(o));
  return forst ? [forst, m[3]!] : [ord];
}

const TAL = "(\\d{1,2}[ .,\\u00a0\\u202f]\\d{3}|\\d{3,5})";
const tal = (s: string) => Number(s.replace(/[^\d]/g, ""));

export function tolkaFraga(text: string): Fraga {
  const f = tomFraga();
  let rest = vik(text.slice(0, 400));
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

  const storlek = (s: string) => { const n = Number(s.replace(",", ".")); if (n >= 34 && n <= 50) f.storlek = n; };
  ta(/(?:storlek|stl|strl|size|eu)\s*(\d{2}(?:[.,]5)?)/, (m) => storlek(m[1]!));
  if (f.storlek === null) ta(/(?:^|\s)(?:i|in)\s+(3[4-9]|4\d|50)(?:[.,](5))?(?=\s|$|[.!?])/, (m) => storlek(m[2] ? `${m[1]}.5` : m[1]!));

  ta(/(?:utan|inte ut i|ingen|inga|slippa|hatar|no|without|can.?t stand|flat)\s+(?:hog\s+|high\s+)?(?:klack(?:ar)?|heels?)/, () => { f.maxKlack = 30; });
  ta(/(?:lag|laga|low)\s+(?:klack|heels?)|\bplatta?\b/, () => { f.maxKlack = 40; });

  const ord = rest.split(/[^a-z0-9]+/).filter(Boolean).flatMap(dela);
  ord.forEach((o, i) => {
    if (fina.has(o)) { f.fint = true; return; }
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
  f.tom = !(f.kategori.length || f.farg.length || f.inteFarg.length || f.material.length || f.underlag.length || f.vader.length || f.last.length || f.storlek || f.minPris || f.maxPris || f.maxKlack || f.fint);
  return f;
}

/**
 * Flera frågor efter varandra i samma samtal. En ny färg, typ eller prisgräns ersätter den gamla.
 * Underlag och väder läggs till, för skorna ska klara allt som sagts.
 */
export function tolkaSamtal(texter: readonly string[]): Fraga {
  const senast = <T>(ny: T[], gammal: T[]) => (ny.length ? ny : gammal);
  const allt = <T>(a: T[], b: T[]) => [...new Set([...a, ...b])];
  return texter.map(tolkaFraga).reduce((g, n) => ({
    kategori: senast(n.kategori, g.kategori),
    farg: senast(n.farg, g.farg).filter((f) => !n.inteFarg.includes(f)),
    inteFarg: allt(g.inteFarg.filter((f) => !n.farg.includes(f)), n.inteFarg),
    material: senast(n.material, g.material),
    underlag: allt(g.underlag, n.underlag),
    vader: allt(g.vader, n.vader),
    last: senast(n.last, g.last),
    storlek: n.storlek ?? g.storlek,
    minPris: n.minPris ?? (n.maxPris !== null && g.minPris !== null && g.minPris > n.maxPris ? null : g.minPris),
    maxPris: n.maxPris ?? g.maxPris,
    maxKlack: n.maxKlack ?? g.maxKlack,
    fint: g.fint || n.fint,
    ord: n.ord,
    tom: g.tom && n.tom,
  }), tomFraga());
}

const iLager = (s: Sko, eu: number | null) => (eu === null ? s.storlekar.some((x) => x.iLager) : s.storlekar.some((x) => x.eu === eu && x.iLager));

/** Lästen kunden bad om, när ingen av skorna har den. */
export function saknadLast(f: Fraga, skor: readonly Sko[]): "bred" | "smal" | null {
  const vill = f.last.find((l) => l === "bred" || l === "smal");
  return vill && skor.length && !skor.some((s) => s.last === vill) ? vill : null;
}

/** Skor som klarar frågans gränser, bäst först. Pris, storlek, typ och klack är gränser. Resten är önskemål. */
export function sok(skor: readonly Sko[], f: Fraga): Traff[] {
  const traffar: Traff[] = [];
  for (const sko of skor) {
    const namn = vik(sko.namn);
    const namntraff = f.ord.find((o) => namn === o || (o.length > 3 && namn.startsWith(o)) || (o.length > 4 && avstand(o, namn, 1) <= 1));
    if (!iLager(sko, f.storlek)) continue;
    if (!namntraff && f.tom) continue;
    if (f.maxPris !== null && sko.pris.belopp > f.maxPris) continue;
    if (f.minPris !== null && sko.pris.belopp < f.minPris) continue;
    if (f.maxKlack !== null && (sko.klackMm === null || sko.klackMm > f.maxKlack)) continue;
    if (sko.farg && f.inteFarg.includes(sko.farg)) continue;
    if (!namntraff && f.kategori.length && !f.kategori.includes(sko.kategori)) continue;
    /* Den som säger regn eller slask ska aldrig få en sko som inte klarar något av det. */
    if (!namntraff && f.vader.length && sko.vader.length && !f.vader.some((v) => sko.vader.includes(v))) continue;

    const skal: Skal[] = [];
    let betyg = 0;
    let missar = 0;
    if (namntraff) { betyg += 20; skal.push({ typ: "namn", varde: sko.namn }); }
    if (f.farg.length) { if (sko.farg && f.farg.includes(sko.farg)) { betyg += 5; skal.push({ typ: "farg", varde: sko.farg }); } else missar += 3; }
    if (f.kategori.length) betyg += 2;
    for (const u of f.underlag) if (sko.underlag.includes(u)) { betyg += 3; skal.push({ typ: "underlag", varde: u }); } else missar += 1;
    for (const v of f.vader) if (sko.vader.includes(v)) { betyg += 3; skal.push({ typ: "vader", varde: v }); } else missar += 2;
    if (f.last.length) { if (sko.last && f.last.includes(sko.last)) { betyg += 3; skal.push({ typ: "last", varde: sko.last }); } else missar += 1; }
    if (f.material.length && !(sko.material.ovandel && f.material.includes(sko.material.ovandel))) missar += 3;
    if (f.fint) { if (sko.kategori === "ballerinor" || sko.kategori === "loafers" || sko.kategori === "pumps") betyg += 2; else if (sko.farg === "vit" || sko.farg === "svart") betyg += 1; else missar += 2; }
    if (f.maxKlack !== null && sko.klackMm !== null) { betyg += 1; skal.push({ typ: "klack", varde: sko.klackMm }); }
    if (f.maxPris !== null) { betyg += 0.5; skal.push({ typ: "pris", varde: sko.pris.belopp }); }
    const bara = f.farg.length > 0 && !(sko.farg && f.farg.includes(sko.farg)) && !f.fint && !namntraff;
    if (bara || (!namntraff && betyg - missar <= 0 && missar > 0)) continue;
    traffar.push({ sko, betyg: betyg - missar, skal });
  }
  /* Regn och slask på samma gång: finns det skor som klarar båda visas bara de. Lästen likaså, för en bred fot får inte plats i en smal sko. */
  const bara = (lista: Traff[], ok: (s: Sko) => boolean) => { const kvar = lista.filter((t) => ok(t.sko) || t.skal.some((x) => x.typ === "namn")); return kvar.length ? kvar : lista; };
  const klararAllt = bara(traffar, (s) => f.vader.every((v) => s.vader.includes(v)));
  return bara(klararAllt, (s) => !f.last.length || f.last.includes(s.last)).sort((a, b) => b.betyg - a.betyg || a.sko.pris.belopp - b.sko.pris.belopp);
}
