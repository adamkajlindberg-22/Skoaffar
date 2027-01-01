/** Räkningen bakom Skohyllan och Dagens skor. Delas av sajten och appen. */
import type { Passvar } from "./grund";

export type Vaderlage = "torrt" | "regn" | "slask" | "minusgrader" | "varme";

export interface Timme {
  /** Timme på dygnet, 0–23, lokal tid. */
  tim: number;
  grad: number;
  /** Nederbörd i mm för timmen. */
  mm: number;
}

export interface Dagslage {
  lage: Vaderlage;
  /** Första timmen med regn eller snö, om det börjar under dagen. */
  fran: number | null;
  min: number;
  max: number;
}

export interface Hyllpar {
  id: string;
  pris: number | null;
  material: string;
  vader: readonly string[];
  /** ÅÅÅÅ-MM-DD, en gång per dag skon burits. */
  burna: readonly string[];
  /** Gånger skon burits innan den ställdes på hyllan. */
  forut?: number;
  vardad: string | null;
  tillagd: string;
  paVag?: boolean;
  /** Dagen skorna kom hem, för skor köpta här. */
  kom?: string | null;
  /** Hur de satt, ur Provrundan eller hyllan. */
  svar?: Passvar | null;
}

/** Kunden har själv sagt att paret inte passar. Då föreslår vi aldrig att det ska användas. */
export const sitterInte = (sko: Pick<Hyllpar, "svar">): boolean => sko.svar === "for_liten" || sko.svar === "for_stor";

const NEDERBORD = 0.2;

/** Dagen mellan 8 och 18, den tid man är ute och går. */
export function sammanfatta(timmar: readonly Timme[]): Dagslage | null {
  const dag = timmar.filter((t) => t.tim >= 8 && t.tim <= 18);
  if (!dag.length) return null;
  const min = Math.round(Math.min(...dag.map((t) => t.grad)));
  const max = Math.round(Math.max(...dag.map((t) => t.grad)));
  const vata = dag.filter((t) => t.mm >= NEDERBORD);
  const fran = vata[0]?.tim ?? null;
  if (vata.length) {
    const kallast = Math.min(...vata.map((t) => t.grad));
    return { lage: kallast <= 1.5 ? (max < 0 ? "minusgrader" : "slask") : "regn", fran, min, max };
  }
  return { lage: max <= 0 ? "minusgrader" : max >= 22 ? "varme" : "torrt", fran, min, max };
}

const dagar = (fran: string, till: string) => Math.round((Date.parse(`${till}T12:00:00Z`) - Date.parse(`${fran}T12:00:00Z`)) / 86_400_000);

/** Öppet köp räknas från dagen kunden fick skorna. Samma tal står i köpvillkoren. */
export const OPPET_KOP_DAGAR = 30;

/** Sista dagen att lämna tillbaka skorna. null när vi inte vet när de kom, när de har burits ute eller när dagen har passerat. */
export function oppetKop(sko: { kom?: string | null; burna: readonly string[]; paVag?: boolean }, idag: string): string | null {
  if (!sko.kom || sko.paVag || sko.burna.length) return null;
  const sista = new Date(Date.parse(`${sko.kom}T12:00:00Z`) + OPPET_KOP_DAGAR * 86_400_000).toISOString().slice(0, 10);
  return sista < idag ? null : sista;
}

/** Läder och mocka formar sig efter foten. Tyg och gummi gör det inte. */
export type Ingang = "skinn" | "mjukt";

/** Råd om hur nya skor gås in: från andra dagen hemma och tre veckor framåt, tills de har burits tio gånger. */
export function gaIn(sko: Pick<Hyllpar, "burna" | "forut" | "kom" | "paVag" | "material" | "svar">, idag: string): Ingang | null {
  if (!sko.kom || sko.paVag || sitterInte(sko) || antalGanger(sko) >= 10) return null;
  const hemma = dagar(sko.kom, idag);
  return hemma < 2 || hemma > 21 ? null : sko.material === "lader" || sko.material === "mocka" ? "skinn" : "mjukt";
}

export type Vard = "impregnering" | "kram" | "borste";

/**
 * Vad skon behöver nu, högst en sak. Karduas egna tumregler:
 * impregnering håller fyra veckor på skor som går i väta, läder vill ha kräm efter ungefär 40 gånger, mocka borstas efter 15.
 * Gummi behöver ingetdera. Det är redan tätt.
 */
export function behover(sko: Hyllpar, idag: string): Vard | null {
  if (sko.paVag || sko.material === "gummi") return null;
  const sedan = sko.vardad ?? sko.tillagd;
  const ganger = sko.vardad ? sko.burna.filter((d) => d > sko.vardad!).length : antalGanger(sko);
  const vat = sko.vader.some((v) => v === "regn" || v === "slask");
  if (vat && ganger >= 3 && dagar(sedan, idag) >= 28) return "impregnering";
  if (sko.material === "mocka" && ganger >= 15) return "borste";
  if (sko.material === "lader" && ganger >= 40) return "kram";
  return null;
}

/**
 * Hyllan minns en enda vårddag per sko. Den får bara flyttas av den syssla som skon väntar på,
 * annars försvinner påminnelsen om impregneringen när man har krämat. Att göra rent räknas inte som vård.
 */
export const raknasSomVard = (gjord: Vard | "rengoring" | "skolj", vantar: Vard | null): boolean => gjord !== "rengoring" && gjord !== "skolj" && (vantar === null || vantar === gjord);

/** Alla gånger skon har burits, även innan den ställdes på hyllan. */
export const antalGanger = (sko: Pick<Hyllpar, "burna" | "forut">): number => sko.burna.length + (sko.forut ?? 0);

/** Vad skon har kostat per gång den burits. null när priset saknas eller den aldrig använts. */
export const kostnadPerGang = (sko: Pick<Hyllpar, "pris" | "burna" | "forut">): number | null =>
  sko.pris === null || antalGanger(sko) === 0 ? null : Math.round(sko.pris / antalGanger(sko));

/**
 * Så många gånger till man behöver gå i skorna för att lagningen inte ska kosta mer per gång än skorna har gjort hittills.
 * null när vi inte vet vad skorna kostade eller hur ofta de har burits.
 */
export const gangerForLagning = (lagning: number, sko: Pick<Hyllpar, "pris" | "burna" | "forut">): number | null => {
  const ganger = antalGanger(sko);
  return !sko.pris || ganger === 0 || !(lagning > 0) ? null : Math.ceil((lagning * ganger) / sko.pris);
};

/** Väder som en sko också klarar någorlunda, om den är gjord för grannen. Högre är bättre. */
export const grannar: Record<Vaderlage, Partial<Record<Vaderlage, number>>> = {
  torrt: { varme: 2, regn: 1, minusgrader: 0.5 },
  varme: { torrt: 2 },
  regn: { slask: 3, minusgrader: 1 },
  slask: { regn: 3, minusgrader: 3 },
  minusgrader: { slask: 3, regn: 1 },
};

/**
 * Bästa paret på hyllan för vädret. En sko som bars i går får helst vila en dag, så att lädret hinner torka.
 * Skor som inte sitter föreslås aldrig. Skor som går att lämna tillbaka, och som kunden inte har sagt sitt om, kommer sist: de får inte bäras ut av misstag.
 * null när inget på hyllan passar vädret.
 */
export function valjPar<T extends Hyllpar>(hylla: readonly T[], lage: Vaderlage, idag: string): T | null {
  const betyg = (s: T) => {
    const klarar = Math.max(0, ...s.vader.map((v) => (v === lage ? 4 : (grannar[lage][v as Vaderlage] ?? 0))));
    if (klarar < 1) return -1;
    const osaker = !s.svar && oppetKop(s, idag) !== null ? 0.001 : 1;
    const senast = s.burna.at(-1);
    const vila = senast && dagar(senast, idag) === 1 ? -1.5 : 0;
    return (klarar + vila - Math.min(antalGanger(s), 200) / 1000) * osaker;
  };
  let bast: T | null = null;
  let hogst = 0;
  for (const s of hylla) {
    if (s.paVag || sitterInte(s)) continue;
    const b = betyg(s);
    if (b > hogst) { bast = s; hogst = b; }
  }
  return bast;
}

/** Paret att visa i dag. Det man redan har tagit på sig står kvar om det klarar vädret. Annars byts förslaget i samma stund som man tar paret, för då har det burits en gång mer. */
export const dagensPar = <T extends Hyllpar>(hylla: readonly T[], lage: Vaderlage, idag: string): T | null =>
  hylla.find((s) => s.burna.includes(idag) && valjPar([s], lage, idag) !== null) ?? valjPar(hylla, lage, idag);
