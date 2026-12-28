import type { Fargnyckel, Kategori, Sko } from "./typer";

/** Färgen på det man har på sig. Fler än skofärgerna, för kläder finns i fler färger än skor. */
export type Plagg = "svart" | "antracit" | "gra" | "vit" | "beige" | "brun" | "marin" | "jeans" | "ljusbla" | "gron" | "vinrod" | "rod" | "rosa" | "rost" | "gul" | "lila";

/** Tygprovets färg, som den ser ut i dagsljus. Samma färg läggs på byxorna i fotot. */
export const plaggton: Record<Plagg, string> = {
  svart: "#26262A", antracit: "#4B4E55", gra: "#96989C", vit: "#EEECE6", beige: "#D6C4A6", brun: "#6B4A35", marin: "#28324F", jeans: "#546E94",
  ljusbla: "#A9C3DD", gron: "#5D6443", vinrod: "#702236", rod: "#B02A30", rosa: "#DDA9AE", rost: "#A9532C", gul: "#D9A93A", lila: "#6D548C",
};
export const plaggen = Object.keys(plaggton) as Plagg[];

const skofarger = ["konjak", "vit", "svart", "marin", "brun", "vinrod", "gra", "gron", "beige"] as const satisfies readonly Fargnyckel[];
/**
 * Karduas egna tumregler för skor till kläder, i ordningen ovan: 3 går bäst, 2 går bra, 1 går men lyfter inget, 0 hade vi hoppat över.
 * Det är smak och ingen lag, och det står på sidan.
 */
const tabell: Record<Plagg, string> = {
  svart: "133002211", antracit: "223113111", gra: "232223111", vit: "321321213", beige: "331332121", brun: "220222123", marin: "331033212", jeans: "332132222",
  ljusbla: "331321213", gron: "332231113", vinrod: "223222212", rod: "133210203", rosa: "232212303", rost: "132331223", gul: "331331212", lila: "133112302",
};

export type Grad = 0 | 1 | 2 | 3;
export const grad = (plagg: Plagg, sko: Fargnyckel): Grad => Number(tabell[plagg][skofarger.indexOf(sko)]) as Grad;

export type Matchskal = "ton" | "vit" | "varm" | "mork" | "lugn";
const iTon: Partial<Record<Plagg, readonly Fargnyckel[]>> = { svart: ["svart"], antracit: ["svart", "gra"], gra: ["gra"], vit: ["vit", "beige"], beige: ["beige"], brun: ["brun", "konjak"], marin: ["marin"], jeans: ["marin"], gron: ["gron"], vinrod: ["vinrod"] };
const kalla = new Set<Plagg>(["antracit", "gra", "marin", "jeans", "ljusbla", "gron"]);
const varma = new Set<Fargnyckel>(["konjak", "brun", "vinrod", "beige"]);
const ljusa = new Set<Plagg>(["vit", "beige", "ljusbla", "rosa", "gul"]);
const morka = new Set<Fargnyckel>(["svart", "marin", "brun", "vinrod", "gron"]);
/** Varför paret går ihop, i en mening. */
export const matchskal = (plagg: Plagg, sko: Fargnyckel): Matchskal =>
  iTon[plagg]?.includes(sko) ? "ton" : sko === "vit" ? "vit" : kalla.has(plagg) && varma.has(sko) ? "varm" : ljusa.has(plagg) && morka.has(sko) ? "mork" : "lugn";

export interface Matchning<T> { bast: T[]; bra: T[]; /** Skofärgerna i butiken som vi hade hoppat över till det här plagget. */ hoppa: Fargnyckel[] }

/** Skorna som går till plagget, i samma ordning som de kom inom varje grupp. Skor utan färg i uppgifterna är inte med. */
export function matcha<T extends Pick<Sko, "farg">>(plagg: Plagg, skor: readonly T[]): Matchning<T> {
  const med = skor.filter((s): s is T & { farg: Fargnyckel } => s.farg !== null);
  return {
    bast: med.filter((s) => grad(plagg, s.farg) === 3),
    bra: med.filter((s) => grad(plagg, s.farg) === 2),
    hoppa: skofarger.filter((f) => grad(plagg, f) === 0 && med.some((s) => s.farg === f)),
  };
}

/** Varför vi hade hoppat över en skofärg: den hamnar nästan rätt, eller drar åt ett helt annat håll. */
export const hoppskal = (sko: Fargnyckel): "nara" | "strider" => (sko === "gron" ? "strider" : "nara");

/** Uppklätt är sorterna man bär till kostym och klänning. Till vardags är allt annat, och loafers går till båda. */
export type Klader = "alla" | "vardag" | "fint";
const kladda: ReadonlySet<Kategori> = new Set(["loafers", "finskor", "pumps", "ballerinor"]);
export const forKlader = <T extends Pick<Sko, "kategori">>(skor: readonly T[], k: Klader): T[] => skor.filter((s) => k === "alla" || (k === "fint" ? kladda.has(s.kategori) : s.kategori === "loafers" || s.kategori === "ballerinor" || !kladda.has(s.kategori)));

/** Plaggen som en skofärg går bäst till. Står på skons sida. En svårare färg, som grönt, har inget som passar perfekt, och då visas det som ligger närmast. */
export function plaggTill(sko: Fargnyckel): Plagg[] {
  const bast = plaggen.filter((p) => grad(p, sko) === 3);
  return bast.length ? bast : plaggen.filter((p) => grad(p, sko) === 2);
}

/** Färgen i OKLab, där lika stora steg ser lika stora ut. Ljus 0–1, styrka och vinkel i grader. */
function oklch(r: number, g: number, b: number) {
  const lin = (v: number) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
  const [R, G, B] = [lin(r), lin(g), lin(b)] as const;
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const c = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { ljus: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, styrka: Math.hypot(a, c), vinkel: ((Math.atan2(c, a) * 180) / Math.PI + 360) % 360 };
}

/**
 * Vad färgen i ett foto heter som plagg. Tyg är nästan alltid mörkare och gråare i ett foto än i verkligheten,
 * så gränsen mot grått är lägre för mörka färger, och blått räknas som marin långt ner i skuggan.
 */
export function lasPlagg(r: number, g: number, b: number): Plagg {
  const { ljus, styrka, vinkel } = oklch(r, g, b);
  const bla = vinkel >= 225 && vinkel < 300;
  if (styrka < (ljus < 0.36 ? (bla ? 0.017 : 0.014) : ljus < 0.7 ? 0.022 : 0.024)) return ljus < 0.31 ? "svart" : ljus < 0.52 ? "antracit" : ljus < 0.84 ? "gra" : "vit";
  if (bla) return ljus < 0.39 ? "marin" : ljus < 0.66 ? "jeans" : "ljusbla";
  if (vinkel >= 300 && vinkel < 345) return ljus > 0.7 ? "rosa" : "lila";
  if (vinkel >= 345 || vinkel < 33) return ljus > 0.68 ? "rosa" : ljus < 0.42 || styrka < 0.07 ? "vinrod" : "rod";
  if (vinkel < 72) return ljus > 0.72 && styrka < 0.1 ? "beige" : styrka >= 0.1 ? "rost" : ljus > 0.62 ? "beige" : "brun";
  if (vinkel < 105) return styrka >= 0.1 && ljus > 0.6 ? "gul" : ljus > 0.68 ? (ljus > 0.92 ? "vit" : "beige") : styrka > 0.05 && vinkel > 95 ? "gron" : ljus > 0.55 ? "beige" : "brun";
  return "gron";
}

/** Skofärgen på en friställd bild ur vårt eget sortiment. Egna foton har ingen känd färg. */
export const fargUrBild = (bild: string | null, skor: readonly Pick<Sko, "handle" | "farg">[]): Fargnyckel | null => {
  const m = bild?.match(/\/([a-z]+)(?:-fri)?\.webp/);
  return (m && skor.find((s) => s.handle === m[1])?.farg) || null;
};

const vik = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const fargord: [Plagg, string][] = [
  ["antracit", "antracit\\w*|morkgra\\w*|charcoal|dark gr[ae]y"], ["ljusbla", "ljusbla\\w*|himmelsbla\\w*|light blue|sky blue|pale blue"], ["marin", "marin(?:bla\\w*)?|morkbla\\w*|bla|blaa|blatt|navy(?: blue)?|dark blue|blue"],
  ["svart", "svarta?|svart|black"], ["gra", "gra|graa|gratt|ljusgra\\w*|gr[ae]y|light gr[ae]y"], ["vit", "vita?|vitt|kritvit\\w*|white|off.?white"], ["beige", "beigea?|beiga|sandfarg\\w*|khaki\\w*|kamelfarg\\w*|camel|cream|tan"],
  ["brun", "bruna?|brunt|morkbrun\\w*|brown|dark brown"], ["gron", "grona?|gront|oliv\\w*|morkgron\\w*|green|olive(?: green)?"], ["vinrod", "vinroda?|vinrott|burgundy|bordeaux|wine red|maroon"],
  ["rod", "roda?|rott|red"], ["rosa", "rosa|pink"], ["rost", "rost\\w*|orangea?|orange|rust|terracotta"], ["gul", "gula?|gult|senapsgul\\w*|yellow|mustard"], ["lila", "lila|purple|violet"],
];
const plaggord = "(?:kostym(?!sko)\\w*|smoking\\w*|frack\\w*|byxor\\w*|byxa|chinos\\w*|kjol\\w*|klanning\\w*|kavaj\\w*|kappa\\w*|drakt\\w*|shorts\\w*|jumpsuit|suits?|tuxedo|trousers|pants|slacks|dress(?:es)?(?! shoes?)|skirts?|jacket|blazer|coat)";
const monster = fargord.map(([p, ord]) => [p, new RegExp(`\\b(?:till |med |ihop med |for |to |with )?(?:en |ett |min |mitt |mina |den |det |de |a |an |my |the )?(?:${ord}) (?:\\w+ )?${plaggord}\\b`)] as const);
const jeans = /\b(?:till |med |ihop med |for |to |with )(?:ett par |mina |de |my |a pair of )?(?:(bla|blaa|svarta|vita|gra|graa|morkbla|ljusbla|blue|black|white|gr[ae]y|dark|light) )?(?:jeans\w*|denim)\b/;
const jeansfarg: Record<string, Plagg> = { svarta: "svart", black: "svart", vita: "vit", white: "vit", gra: "gra", graa: "gra", gray: "gra", grey: "gra", ljusbla: "ljusbla", light: "ljusbla" };

/** "Skor till en marinblå kostym": plaggets färg, och meningen utan plagget. null när inget plagg nämns. */
export function finnPlagg(text: string): { plagg: Plagg; rest: string; klatt: boolean } | null {
  const s = vik(text);
  const j = s.match(jeans);
  if (j) return { plagg: jeansfarg[j[1] ?? ""] ?? "jeans", rest: s.replace(j[0], " "), klatt: false };
  for (const [plagg, m] of monster) {
    const t = s.match(m);
    if (t) return { plagg, rest: s.replace(t[0], " "), klatt: /kostym|smoking|frack|suit|tuxedo|drakt/.test(t[0]) };
  }
  return null;
}
