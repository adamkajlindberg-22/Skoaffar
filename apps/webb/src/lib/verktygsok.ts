/** Verktygen man kan söka fram. Orden man kan tänkas skriva står i texterna, under sokning.verktygsord. */
export const sokbara = [
  ["valj", "/hjalp-mig-valja"], ["fotpasset", "/fotpasset"], ["rontgen", "/skorontgen"], ["matcha", "/matcha"], ["jamfor", "/jamfor"], ["svep", "/svep"], ["fraga", "/fraga"], ["studion", "/studion"], ["hyllan", "/skohyllan"], ["dagens", "/dagens-skor"],
  ["packa", "/packa"], ["snorningen", "/snorningen"], ["skovard", "/skovard"], ["laga", { pathname: "/skovard", query: { visa: "laga" } }], ["provrundan", "/provrundan"], ["frakt", "/frakt-och-retur"],
] as const;
export type Sokbart = (typeof sokbara)[number][0];

const delar = (s: string) => s.toLocaleLowerCase("sv").split(/[^\p{L}\d]+/u).filter((o) => o.length > 2);

/** I sökrutan räcker början på ett ord, för man skriver fortfarande. */
export const sokVerktyg = (text: string, ord: (namn: Sokbart) => string) => {
  const skrivna = delar(text);
  return sokbara.filter(([n]) => delar(ord(n)).some((o) => skrivna.some((s) => o.startsWith(s))));
};

/* Verktygen för skor man redan har. "Klack", "prova" och "storlek" är oftast ett önskemål om en ny sko. */
const egna = new Set<Sokbart>(["snorningen", "laga", "packa", "skovard", "provrundan"]);
const tvetydiga = new Set(["klack", "heel", "prova", "hemma", "try", "home", "storlek", "size", "sko", "skor", "skorna", "shoe", "shoes", "skon"]);
/** I en hel mening måste hela ordet stämma, annars gissar vi fel. */
export const forEgnaSkor = (text: string, ord: (namn: Sokbart) => string) => {
  const skrivna = new Set(delar(text).filter((s) => !tvetydiga.has(s)));
  return sokbara.filter(([n]) => egna.has(n) && delar(ord(n)).some((o) => skrivna.has(o))).slice(0, 2);
};
