import type { Kategori, Sko } from "./typer";

/** Alla sorter vi säljer, i den ordning de visas, med den friställda sko som får stå för sorten. */
export const sortbild: Record<Kategori, string> = {
  sneakers: "omvag", stovlar: "station", kangor: "stig", loafers: "foaje", finskor: "mote",
  ballerinor: "ballerina", pumps: "premiar", lopskor: "varv", sandaler: "brygga", tofflor: "sondag",
};
export const sorter = Object.keys(sortbild) as Kategori[];

/** Sorterna som finns i butiken just nu, i samma ordning överallt. */
export const sorterI = (skor: readonly Pick<Sko, "kategori">[]): Kategori[] => sorter.filter((k) => skor.some((s) => s.kategori === k));

/** Går skon att köpa i någon storlek? */
export const iLager = (s: Pick<Sko, "storlekar">): boolean => s.storlekar.some((x) => x.iLager);

/** Saker man gör i skor. Orden och sökningen står i texterna, under meny.tillfalle. */
export const tillfallen = ["regn", "kontor", "fest", "lopning", "skog", "sommar", "hemma"] as const;

/** Blandar sorterna, så att de första i listan visar hela bredden. */
export function blanda<T extends Pick<Sko, "kategori">>(skor: readonly T[], antal = skor.length): T[] {
  const hogar = new Map<Kategori, T[]>();
  for (const s of skor) hogar.set(s.kategori, [...(hogar.get(s.kategori) ?? []), s]);
  const ut: T[] = [];
  for (let varv = 0; ut.length < Math.min(antal, skor.length); varv++) for (const h of hogar.values()) { const s = h[varv]; if (s && ut.length < antal) ut.push(s); }
  return ut;
}

/**
 * Har kunden mätt sig kommer skorna som sitter först, sedan de vi saknar mått på och sist de som inte sitter. Slutsålda par ligger alltid efter dem som går att köpa.
 * I övrigt behålls ordningen.
 */
export function sittandeForst<T extends Pick<Sko, "storlekar">>(skor: readonly T[], sitter: ((s: T) => boolean) | null): T[] {
  const plats = (s: T) => (!s.storlekar.some((x) => x.iLager) ? 3 : !sitter || sitter(s) ? 0 : s.storlekar.some((x) => x.matt) ? 2 : 1);
  return skor.map((s) => [plats(s), s] as const).sort((a, b) => a[0] - b[0]).map(([, s]) => s);
}

/** Sorter man väljer mellan för samma sak: till festen, ute i vätan, till vardags och i värmen. */
const slakter: readonly Kategori[][] = [["pumps", "ballerinor", "loafers", "finskor"], ["stovlar", "kangor"], ["sneakers", "lopskor"], ["sandaler", "tofflor"]];

/**
 * Skor som liknar den här, närmast först. Samma sort väger mest, sedan släkten, vädret och underlaget de är gjorda för och klackens höjd.
 * Samma modell i en annan färg räknas inte. Den väljer man redan bland färgerna.
 */
export function liknar<T extends Pick<Sko, "handle" | "kategori" | "vader" | "underlag" | "klackMm" | "pris" | "syskon">>(sko: T, alla: readonly T[]): T[] {
  const delar = <V,>(a: readonly V[], b: readonly V[]) => a.filter((x) => b.includes(x)).length / Math.max(1, new Set([...a, ...b]).size);
  const lik = (s: T) => (s.kategori === sko.kategori ? 3 : slakter.some((g) => g.includes(s.kategori) && g.includes(sko.kategori)) ? 1.5 : 0) + 1.5 * delar(s.vader, sko.vader) + delar(s.underlag, sko.underlag) + (s.klackMm !== null && sko.klackMm !== null && Math.abs(s.klackMm - sko.klackMm) <= 10 ? 0.5 : 0);
  return alla.filter((s) => s.handle !== sko.handle && !sko.syskon.includes(s.handle)).sort((a, b) => lik(b) - lik(a) || Math.abs(a.pris.belopp - sko.pris.belopp) - Math.abs(b.pris.belopp - sko.pris.belopp));
}

/* Var skorna står i fotot av skoväggen. Fotot är 5461 av originalets 5504 punkter brett, och måtten kommer från bildverkstad/skovagg.py. */
const X = (v: number) => ((v / 1900) * 5504 - 21.5) / 54.61;
const Y = (v: number) => ((v / 1900) * 5504) / 30.72;
const kant = [345, 661, 976] as const;
const plats = (sort: Kategori, plan: 0 | 1 | 2, fran: number, till: number, hojd: number, gummi = false) =>
  ({ sort, gummi, x: X(fran), y: Y(kant[plan] - hojd), b: X(till) - X(fran), h: Y(hojd + 54) });

/** Sorterna på skoväggen, i procent av fotot. Rutan täcker skorna och hyllkanten under dem, där namnet står. */
export const vaggplatser = [
  plats("stovlar", 0, 246, 800, 230), plats("kangor", 0, 822, 1404, 170), plats("stovlar", 0, 1424, 1692, 230, true),
  plats("sneakers", 1, 246, 1108, 130), plats("lopskor", 1, 1126, 1404, 130), plats("ballerinor", 1, 1424, 1692, 130),
  plats("loafers", 2, 236, 512, 140), plats("finskor", 2, 540, 826, 140), plats("pumps", 2, 848, 1108, 140), plats("sandaler", 2, 1126, 1404, 140), plats("tofflor", 2, 1420, 1692, 140),
];

/* Den stående väggen för telefonen är klippt ur samma foto, tre skor på varje hylla. Måtten är i en 1066 punkter bred bild. */
const hogkant = [320, 636, 951, 1266] as const;
const hogplats = (sort: Kategori, plan: 0 | 1 | 2 | 3, mitt: number, bredd: number, hojd: number, gummi = false) =>
  ({ sort, gummi, x: (mitt - bredd / 2) / 10.66, y: (hogkant[plan] - hojd) / 13.47, b: bredd / 10.66, h: (hojd + (plan === 3 ? 66 : 54)) / 13.47 });

/** Sorterna på den stående skoväggen, i procent av fotot. Under den nedersta hyllan finns mer plats för namnet. */
export const vaggplatserHog: typeof vaggplatser = [
  hogplats("stovlar", 0, 258, 292, 236), hogplats("kangor", 0, 553, 292, 170), hogplats("stovlar", 0, 853, 300, 236, true),
  hogplats("sneakers", 1, 408, 580, 150), hogplats("lopskor", 1, 850, 292, 150),
  hogplats("loafers", 2, 253, 290, 150), hogplats("finskor", 2, 559, 300, 150), hogplats("pumps", 2, 857, 290, 150),
  hogplats("ballerinor", 3, 270, 280, 150), hogplats("sandaler", 3, 557, 288, 150), hogplats("tofflor", 3, 848, 290, 150),
];

/** Väggen visar tio sorter. Har butiken färre än så här lovar den för mycket, och då börjar sidan med skorna i stället. */
const VAGGEN_MINST = 5;

/** Vad skoväggen får visa och säga med skorna som finns just nu, lika på sajten och i appen. `null` när sorterna är för få. */
export function paVaggen(skor: readonly Pick<Sko, "kategori" | "material">[]) {
  const finns = sorterI(skor), gummi = skor.some((s) => s.material.ovandel === "gummi");
  if (finns.length < VAGGEN_MINST) return null;
  return {
    /** Nyckeln under start.skovaggen. Den långa nämner gummistövlar och pumps. */
    text: gummi && finns.includes("pumps") ? "text" : "textKort",
    platser: (vagg: typeof vaggplatser) => vagg.filter((p) => finns.includes(p.sort) && (!p.gummi || gummi)),
  } as const;
}

/** Vad det är för sko, utan lästen: "Löpsko i ljusgrå stickad väv". Står på kortet när vi inte vet hur skon sitter. */
export const utanLast = (rubrik: string) => rubrik.replace(/, [^,]+ (läst|last)$/, "");
