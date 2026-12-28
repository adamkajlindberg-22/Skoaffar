import type { Kategori, Sko } from "./typer";

/** Alla sorter vi säljer, i den ordning de visas, med den friställda sko som får stå för sorten. */
export const sortbild: Record<Kategori, string> = {
  sneakers: "omvag", stovlar: "station", kangor: "stig", loafers: "foaje", finskor: "mote",
  ballerinor: "ballerina", pumps: "premiar", lopskor: "varv", sandaler: "brygga", tofflor: "sondag",
};
export const sorter = Object.keys(sortbild) as Kategori[];

/** Sorterna som finns i butiken just nu, i samma ordning överallt. */
export const sorterI = (skor: readonly Pick<Sko, "kategori">[]): Kategori[] => sorter.filter((k) => skor.some((s) => s.kategori === k));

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
