import { spar, type Hal, type Snorning } from "@kardua/passform";

/*
 * Ritar snöret ovanpå fotot av den osnörda skon (snorning.webp). Väven är fotograferad (snorvav.webp).
 * Alla mått är punkter i fotots original, 3584 × 4800. Hålen och lädrets kanter är inmätta i det, se bildverkstad/LÄSMIG.md.
 */
export const FOTO = { b: 3584, h: 4800 } as const;
type P = readonly [x: number, y: number];

const hal: Record<Hal, P> = {
  v0: [1426, 1414], v1: [1443, 1630], v2: [1446, 1851], v3: [1443, 2073], v4: [1435, 2294], v5: [1422, 2527], v6: [1410, 2758],
  h0: [2170, 1399], h1: [2163, 1617], h2: [2168, 1834], h3: [2172, 2055], h4: [2186, 2283], h5: [2201, 2513], h6: [2220, 2744],
};
/** Lädrets kant mot plösen. Snöret som går under lädret syns bara mellan kanterna. */
const kantV: P[] = [[1434, 1200], [1515, 1260], [1550, 1311], [1567, 1422], [1577, 1533], [1583, 1633], [1583, 1805], [1579, 2006], [1571, 2158], [1566, 2289], [1562, 2410], [1559, 2520], [1552, 2611], [1535, 2732], [1507, 2833], [1459, 2914], [1383, 3004], [1333, 3065]];
const kantH: P[] = [[2124, 1200], [2069, 1260], [2044, 1311], [2030, 1402], [2025, 1502], [2023, 1623], [2028, 1805], [2035, 1986], [2042, 2158], [2051, 2309], [2057, 2440], [2067, 2551], [2089, 2692], [2119, 2803], [2160, 2893], [2210, 2974], [2261, 3065]];

const BREDD = 84;
const LEDER = 62;
/** Knutens mitt på plösen. */
const KNUT: P = [1812, 2920];

/** En bit snöre: vägen, och var den går under något annat. */
interface Bit {
  vag: P[];
  /** Vilka lädersidor biten göms av. */
  dold: { v: boolean; h: boolean };
  /** Smalnar av och mörknar där snöret går genom ett hål. */
  halA: boolean;
  halB: boolean;
  bredd?: number;
  /** Hur högt över lädret snöret ligger mitt på biten. Ger skuggan. */
  hojd: number;
  /** Snöret är vikt där biten slutar eller börjar. */
  vik?: "a" | "b";
  /** Slutar i en spets, som ett riktigt skosnöre. */
  spets?: boolean;
  tid: number;
}

const punkt = (a: P, b: P, c: P, d: P, t: number): P => {
  const u = 1 - t, k0 = u * u * u, k1 = 3 * u * u * t, k2 = 3 * u * t * t, k3 = t * t * t;
  return [k0 * a[0] + k1 * b[0] + k2 * c[0] + k3 * d[0], k0 * a[1] + k1 * b[1] + k2 * c[1] + k3 * d[1]];
};
/** Lägger ut punkter med jämna steg längs en eller flera kurvor. */
function bana(...kurvor: [P, P, P, P][]): P[] {
  const ut: P[] = [];
  for (const [a, b, c, d] of kurvor) for (let i = ut.length ? 1 : 0; i <= 60; i++) ut.push(punkt(a, b, c, d, i / 60));
  return ut;
}
const rak = (a: P, b: P, bagX = 0, bagY = 0): P[] => {
  const m = (t: number): P => [a[0] + (b[0] - a[0]) * t + bagX, a[1] + (b[1] - a[1]) * t + bagY];
  return bana([a, m(0.33), m(0.67), b]);
};

const speglad = ([x, y]: P): P => [2 * KNUT[0] - x, y];

/** Alla bitar i den ordning man gör dem, med vilket steg i beskrivningen de hör till. */
export function bitar(s: Snorning): { bit: Bit; steg: number }[] {
  const ut: { bit: Bit; steg: number }[] = [];
  for (const d of spar(s)) {
    const a = hal[d.fran], b = hal[d.till];
    const sidaA = d.fran[0], sidaB = d.till[0];
    const samma = sidaA === sidaB;
    const ute = sidaA === "v" ? -1 : 1;
    const dold = { v: false, h: false };
    if (!d.synligFran) dold[sidaA as "v" | "h"] = true;
    if (!d.synligTill) dold[sidaB as "v" | "h"] = true;
    const ovan = d.synligFran && d.synligTill;
    ut.push({
      steg: d.steg,
      bit: { vag: rak(a, b, samma && ovan ? ute * (d.steg === s.steg.length - 1 && s.oglor ? -62 : 26) : 0, samma ? 0 : 14), dold, halA: d.synligFran, halB: d.synligTill, hojd: ovan ? (samma ? 8 : 34) : d.synligFran || d.synligTill ? 22 : 8, tid: samma ? 0.6 : 1 },
    });
  }
  const sista = s.steg.length;
  if (s.oglor) {
    /* Varje ände kommer fram under lädret, går under snöret i öglan på andra sidan, viks om det och tillbaka mot mitten. */
    const fram: P[] = bana([[2230, 2738], [2000, 2676], [1700, 2650], [1402, 2640]]);
    const oga = ut.slice(-2).map((x) => x.bit);
    for (const spegla of [true, false]) {
      ut.push({ steg: sista, bit: { vag: spegla ? fram.map(speglad) : fram, dold: { v: spegla, h: !spegla }, halA: false, halB: false, vik: "b", hojd: 26, tid: 1.1 } });
      /* Öglan ligger ovanpå änden som går genom den. */
      ut.push({ steg: sista, bit: { ...oga[spegla ? 1 : 0]!, tid: 0 } });
    }
  }
  /* Sist: ändarna till mitten, öglorna, ändarna som hänger och knuten över alltihop. */
  const knyt = sista + (s.oglor ? 1 : 0);
  const slut = s.andar.map((a) => a.at(-1)!) as [readonly [Hal, "upp" | "ner"], readonly [Hal, "upp" | "ner"]];
  for (const ande of [0, 1] as const) {
    const [h, riktning] = slut[ande];
    const vanster = h[0] === "v";
    const start: P = s.oglor ? (vanster ? speglad([1404, 2646]) : [1404, 2646]) : hal[h];
    const mot: P = [KNUT[0] + (start[0] < KNUT[0] ? -20 : 20), KNUT[1]];
    ut.push({ steg: knyt, bit: { vag: bana([start, [start[0] + (mot[0] - start[0]) * 0.36, start[1] + 40], [start[0] + (mot[0] - start[0]) * 0.76, mot[1] - 74], mot]), dold: { v: false, h: false }, halA: riktning === "upp" && !s.oglor, halB: false, vik: s.oglor ? "a" : undefined, hojd: 26, tid: 0.6 } });
  }
  const k = KNUT;
  const hv: P[] = bana([[k[0] - 14, k[1] + 6], [k[0] - 90, k[1] + 150], [k[0] - 210, k[1] + 330], [k[0] - 236, k[1] + 520]]);
  const hh: P[] = bana([[k[0] + 14, k[1] + 6], [k[0] + 70, k[1] + 170], [k[0] + 232, k[1] + 300], [k[0] + 262, k[1] + 560]]);
  ut.push({ steg: knyt, bit: { vag: hv, dold: { v: false, h: false }, halA: false, halB: false, hojd: 40, spets: true, tid: 0.6 } });
  ut.push({ steg: knyt, bit: { vag: hh, dold: { v: false, h: false }, halA: false, halB: false, hojd: 40, spets: true, tid: 0.6 } });
  const ogla = (x: number, dy: number): P[] => bana(
    [[k[0], k[1]], [k[0] + x * 0.35, k[1] - 92 + dy], [k[0] + x * 0.96, k[1] - 74 + dy], [k[0] + x, k[1] + 52 + dy]],
    [[k[0] + x, k[1] + 52 + dy], [k[0] + x * 1.03, k[1] + 176 + dy], [k[0] + x * 0.42, k[1] + 124 + dy], [k[0], k[1] + 8]],
  );
  ut.push({ steg: knyt, bit: { vag: ogla(-430, 4), dold: { v: false, h: false }, halA: false, halB: false, hojd: 44, tid: 1 } });
  ut.push({ steg: knyt, bit: { vag: ogla(446, 18), dold: { v: false, h: false }, halA: false, halB: false, hojd: 44, tid: 1 } });
  ut.push({ steg: knyt, bit: { vag: rak([k[0] - 8, k[1] - 52], [k[0] + 10, k[1] + 56], 9), dold: { v: false, h: false }, halA: false, halB: false, bredd: 104, hojd: 20, tid: 0.3 } });
  return ut;
}

/** Solen kommer från vänster. Högra lädersidan lutar bort från den, och kanten till vänster skuggar plösen. */
const mjuk = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const ljuset = (x: number, under: boolean) => {
  const hoger = 1.02 - 0.44 * mjuk(1860, 2100, x);
  return under ? hoger * (0.34 + 0.66 * mjuk(1650, 1678, x)) : hoger;
};

function mellanrum(dold: Bit["dold"]): Path2D | null {
  if (!dold.v && !dold.h) return null;
  const p = new Path2D();
  const v: P[] = dold.v ? kantV : [[0, 0], [0, FOTO.h]];
  const h: P[] = dold.h ? kantH : [[FOTO.b, 0], [FOTO.b, FOTO.h]];
  const varv = [[v[0]![0], 0] as P, ...v, [v.at(-1)![0], FOTO.h] as P, [h.at(-1)![0], FOTO.h] as P, ...[...h].reverse(), [h[0]![0], 0] as P];
  varv.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  p.closePath();
  return p;
}

/** Ritar en bit så långt den har kommit, 0 till 1. Skalan är redan satt så att fotots punkter gäller. */
export function ritaBit(c: CanvasRenderingContext2D, vav: CanvasImageSource & { width: number; height: number }, bit: Bit, hur: number, skala: number) {
  if (hur <= 0) return;
  const { vag } = bit;
  const langd: number[] = [0];
  for (let i = 1; i < vag.length; i++) langd.push(langd[i - 1]! + Math.hypot(vag[i]![0] - vag[i - 1]![0], vag[i]![1] - vag[i - 1]![1]));
  const hela = langd.at(-1)!;
  const slut = hela * Math.min(1, hur);
  const full = bit.bredd ?? BREDD;
  const steg = Math.max(3, 1.6 / skala);
  const rand: { x: number; y: number; r: number; b: number; s: number }[] = [];
  for (let s = 0, i = 1; ; s = Math.min(slut, s + steg)) {
    while (i < vag.length - 1 && langd[i]! < s) i++;
    const f = (s - langd[i - 1]!) / Math.max(1e-6, langd[i]! - langd[i - 1]!);
    const a = vag[i - 1]!, b = vag[i]!;
    let bredd = full;
    if (bit.halA) bredd = Math.min(bredd, 46 + (full - 46) * mjuk(0, LEDER, s));
    if (bit.halB) bredd = Math.min(bredd, 46 + (full - 46) * mjuk(0, LEDER, hela - s));
    if (bit.spets) bredd = Math.min(bredd, 26 + (full - 26) * mjuk(70, 120, hela - s));
    rand.push({ x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, r: Math.atan2(b[1] - a[1], b[0] - a[0]), b: bredd, s });
    if (s >= slut) break;
  }

  c.save();
  const klipp = mellanrum(bit.dold);
  if (klipp) c.clip(klipp);

  /* Skuggan: snörets form, flyttad bort från solen och suddig. Formen ritas utanför bild, bara skuggan syns. */
  const bort = FOTO.b * 2;
  for (const [mult, sudd, styrka] of [[1, 13, 0.62], [0.2, 5, 0.42]] as const) {
    c.save();
    c.shadowColor = `rgba(18, 6, 4, ${styrka})`;
    c.shadowBlur = sudd * skala;
    c.shadowOffsetX = bort * skala;
    c.beginPath();
    const kant = (tecken: number) => rand.map((p) => {
      const h = bit.hojd * 1.5 * mult * Math.sin(Math.PI * Math.min(1, Math.max(bit.halA ? 0 : 0.5, p.s / hela)));
      return [p.x - bort + h * 1.15 - Math.sin(p.r) * (p.b / 2) * tecken, p.y + h * 0.42 + Math.cos(p.r) * (p.b / 2) * tecken] as const;
    });
    [...kant(1), ...kant(-1).reverse()].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.fill();
    c.restore();
  }

  const under = bit.dold.v;
  const { a: sk, e: ex, f: ey } = c.getTransform();
  for (let i = 0; i < rand.length - 1; i++) {
    const p = rand[i]!, q = rand[i + 1]!;
    const lang = q.s - p.s + 1.4 / skala;
    let l = ljuset(p.x, under && p.x < 1700);
    if (bit.halA) l *= 0.5 + 0.5 * mjuk(0, 44, p.s);
    if (bit.halB) l *= 0.5 + 0.5 * mjuk(0, 44, hela - p.s);
    if (bit.vik) l *= 0.55 + 0.45 * mjuk(0, 34, bit.vik === "a" ? p.s : hela - p.s);
    const cos = Math.cos(p.r) * sk, sin = Math.sin(p.r) * sk;
    c.setTransform(cos, sin, -sin, cos, ex + p.x * sk, ey + p.y * sk);
    const spets = bit.spets && hela - p.s < 74;
    if (spets) {
      const g = c.createLinearGradient(0, -p.b / 2, 0, p.b / 2);
      g.addColorStop(0, "#1C368F"); g.addColorStop(0.35, "#6E8FE6"); g.addColorStop(1, "#0E1D57");
      c.fillStyle = g;
      c.fillRect(0, -p.b / 2, lang, p.b);
    } else {
      /* Väven upprepas längs snöret. 1,5 punkter i fotot för varje punkt i remsan. */
      const vb = vav.width, u = (p.s / 1.5) % (vb - 4);
      c.drawImage(vav, u, 0, Math.max(1, lang / 1.5), vav.height, 0, -p.b / 2, lang, p.b);
    }
    if (l < 0.99) { c.fillStyle = `rgba(8, 8, 26, ${(1 - l).toFixed(3)})`; c.fillRect(0, -p.b / 2 - 0.5, lang, p.b + 1); }
  }
  c.restore();
}

/** Bitar som går under lädret på båda sidor ligger underst, även när de görs sist. */
export const arUnderst = (b: Bit) => b.dold.v && b.dold.h;

/** Den del av fotot där snöret kan hamna. Duken täcker bara den, så att den kan vara skarp utan att bli tung. */
export const DUK = { x: 1200, y: 1290, b: 1240, h: 2310 } as const;

export type { Bit };
