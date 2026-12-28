/**
 * Sätten att snöra om en sko, som data. Sajten ritar snöret efter dem, och appen visar samma bilder.
 * Skon ses uppifrån med tån uppåt på bilden. Hålen heter v0–v6 till vänster och h0–h6 till höger, 0 närmast tån.
 */

export const HALRADER = 7;
export type Hal = `${"v" | "h"}${0 | 1 | 2 | 3 | 4 | 5 | 6}`;
/** upp: snöret kommer underifrån ut genom hålet. ner: det går uppifrån in i hålet. */
export type Steg = readonly [Hal, "upp" | "ner"];
export type Snorningsnamn = "vanlig" | "halen" | "vrist" | "framfot" | "stortan" | "rak";

export interface Snorning {
  /** Ligger snörets mitt ovanpå skon mellan de två nedersta hålen? Annars går det under. */
  over: boolean;
  /** Vägen för varje ände efter det nedersta hålet. Den första börjar i v0, den andra i h0. */
  andar: readonly [readonly Steg[], readonly Steg[]];
  /** Ändarna korsas till sist genom varandras öglor. */
  oglor: boolean;
  /** Så många drag per ände som är gjorda efter varje steg i beskrivningen. Sedan knyter man. */
  steg: readonly (readonly [number, number])[];
}

export interface Snordrag {
  fran: Hal;
  till: Hal;
  /** Ligger snöret ovanpå lädret där draget börjar, och där det slutar? */
  synligFran: boolean;
  synligTill: boolean;
  /** Vilken ände. null för biten i mitten. */
  ande: 0 | 1 | null;
  /** I vilket steg av beskrivningen draget görs. */
  steg: number;
}

const spegel = (vag: readonly Steg[]): Steg[] => vag.map(([hal, riktning]) => [`${hal[0] === "v" ? "h" : "v"}${hal[1]}` as Hal, riktning]);
const lika = (vag: readonly Steg[]): readonly [readonly Steg[], readonly Steg[]] => [vag, spegel(vag)];

export const snorningar: Record<Snorningsnamn, Snorning> = {
  vanlig: {
    over: false,
    andar: lika([["h1", "upp"], ["v2", "upp"], ["h3", "upp"], ["v4", "upp"], ["h5", "upp"], ["v6", "upp"]]),
    oglor: false,
    steg: [[1, 1], [6, 6]],
  },
  halen: {
    over: false,
    andar: lika([["h1", "upp"], ["v2", "upp"], ["h3", "upp"], ["v4", "upp"], ["h5", "upp"], ["h6", "ner"]]),
    oglor: true,
    steg: [[5, 5], [6, 6]],
  },
  vrist: {
    over: false,
    andar: lika([["h1", "upp"], ["v2", "upp"], ["v3", "ner"], ["h4", "upp"], ["v5", "upp"], ["h6", "upp"]]),
    oglor: false,
    steg: [[2, 2], [3, 3], [6, 6]],
  },
  framfot: {
    over: false,
    andar: lika([["v1", "ner"], ["v2", "upp"], ["h3", "upp"], ["v4", "upp"], ["h5", "upp"], ["v6", "upp"]]),
    oglor: false,
    steg: [[2, 2], [6, 6]],
  },
  stortan: {
    over: true,
    andar: [
      [["h6", "upp"]],
      [["v1", "upp"], ["h1", "ner"], ["v2", "upp"], ["h2", "ner"], ["v3", "upp"], ["h3", "ner"], ["v4", "upp"], ["h4", "ner"], ["v5", "upp"], ["h5", "ner"], ["v6", "upp"]],
    ],
    oglor: false,
    steg: [[0, 0], [1, 0], [1, 11]],
  },
  rak: {
    over: true,
    andar: [
      [["h1", "upp"], ["v1", "ner"], ["h3", "upp"], ["v3", "ner"], ["h5", "upp"], ["v5", "ner"], ["v6", "upp"]],
      [["v2", "upp"], ["h2", "ner"], ["v4", "upp"], ["h4", "ner"], ["h6", "upp"]],
    ],
    oglor: false,
    steg: [[0, 0], [2, 2], [7, 5]],
  },
};

/** Alla hål som används, i ordning. */
export const halen = (s: Snorning): Hal[] => ["v0", "h0", ...s.andar.flatMap((a) => a.map(([hal]) => hal))];

/** Snörets alla bitar i den ordning man gör dem, varannan ände. */
export function spar(s: Snorning): Snordrag[] {
  const ut: Snordrag[] = [{ fran: "v0", till: "h0", synligFran: s.over, synligTill: s.over, ande: null, steg: 0 }];
  const nu: [{ hal: Hal; ovanpa: boolean }, { hal: Hal; ovanpa: boolean }] = [{ hal: "v0", ovanpa: !s.over }, { hal: "h0", ovanpa: !s.over }];
  const gjorda: [number, number] = [0, 0];
  for (const [steg, klart] of s.steg.entries()) {
    while (gjorda[0] < klart[0] || gjorda[1] < klart[1]) {
      for (const ande of [0, 1] as const) {
        if (gjorda[ande] >= klart[ande]) continue;
        const [hal, riktning] = s.andar[ande][gjorda[ande]]!;
        ut.push({ fran: nu[ande].hal, till: hal, synligFran: nu[ande].ovanpa, synligTill: riktning === "ner", ande, steg });
        nu[ande].hal = hal;
        nu[ande].ovanpa = riktning === "upp";
        gjorda[ande]++;
      }
    }
  }
  return ut;
}
