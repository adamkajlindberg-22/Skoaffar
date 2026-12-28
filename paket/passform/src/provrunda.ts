import { bedom, jamforSkor, langstaFoten, luftFramforTan, type Fotpar, type Passning, type Passvar, type Skostorlek, type Skotyp } from "./grund";
import type { Snorningsnamn } from "./snorning";

/** Vad man känner när man provar hemma. Tårna först, för längden går inte att snöra bort. */
export interface Provsvar {
  tarna: "tar_i" | "lagom" | "langt";
  bredden: "lagom" | "trycker";
  vristen: "lagom" | "trycker";
  halen: "sitter" | "glider" | "ur";
}
export const provfragor = { tarna: ["tar_i", "lagom", "langt"], bredden: ["lagom", "trycker"], vristen: ["lagom", "trycker"], halen: ["sitter", "glider", "ur"] } as const satisfies { [K in keyof Provsvar]: readonly Provsvar[K][] };

export interface Provdom {
  rad: "behall" | "snora" | "storre" | "mindre" | "bredare";
  /** Snörningen som hjälper, om någon gör det. */
  snora: Extract<Snorningsnamn, "halen" | "vrist" | "framfot"> | null;
  /** Det som sparas på hyllan, och som nästa sko jämförs med. */
  svar: Passvar;
}

/**
 * Vad man ska göra med ett par man provat hemma.
 * För kort är alltid för kort. För långt spelar bara roll om hälen inte sitter. Resten går oftast att snöra om, men bara i skor med snören.
 */
export function domProvrundan({ tarna, bredden, vristen, halen }: Provsvar, snoren: boolean): Provdom {
  if (tarna === "tar_i") return { rad: "storre", snora: null, svar: "for_liten" };
  if (tarna === "langt" && halen !== "sitter") return { rad: "mindre", snora: null, svar: halen === "ur" ? "for_stor" : "lite_stor" };
  if (bredden === "trycker") return snoren ? { rad: "snora", snora: "framfot", svar: "lite_liten" } : { rad: "bredare", snora: null, svar: "lite_liten" };
  if (vristen === "trycker") return snoren ? { rad: "snora", snora: "vrist", svar: "perfekt" } : { rad: "bredare", snora: null, svar: "lite_liten" };
  if (halen === "ur") return snoren ? { rad: "snora", snora: "halen", svar: "lite_stor" } : { rad: "mindre", snora: null, svar: "for_stor" };
  if (halen === "glider") return snoren ? { rad: "snora", snora: "halen", svar: "lite_stor" } : { rad: "behall", snora: null, svar: "lite_stor" };
  return { rad: "behall", snora: null, svar: tarna === "langt" ? "lite_stor" : "perfekt" };
}

/** Varför rådet blev som det blev. Varje skäl har en egen text. */
export function provskal({ rad, snora }: Provdom, { tarna, halen }: Provsvar) {
  if (rad === "behall") return halen === "glider" ? "glider" : tarna === "langt" ? "langt" : "perfekt";
  if (rad === "snora") return snora!;
  return rad === "mindre" && tarna !== "langt" ? "ur" : rad;
}

/** Säger måttet emot det foten känner? Då är det oftast måttet som är fel. */
export const motsager = (rad: Provdom["rad"], enligtMatt: Passning): boolean =>
  (rad === "storre" && enligtMatt !== "tajt" && enligtMatt !== "klammer") || (rad === "mindre" && enligtMatt !== "rymlig" && enligtMatt !== "glappar");

/** Det som lyser i bilden: stället man känner på, eller det som avgjorde. */
export const provstalle = ({ rad, snora }: Provdom): keyof Provsvar | null => (rad === "behall" ? null : rad === "bredare" || snora === "framfot" ? "bredden" : snora === "vrist" ? "vristen" : snora === "halen" ? "halen" : "tarna");

export interface Byte<T> {
  storlek: T;
  /** Så många millimeter längre inuti. Negativt om den är kortare, null när något av måtten saknas. */
  mm: number | null;
  passning: Passning | null;
  luft: number | null;
}

/** Storleken närmast över eller under. Hoppar aldrig förbi en som är slut, för två steg är för mycket. */
export function bytStorlek<T extends { eu: number; matt: Skostorlek | null }>(storlekar: readonly T[], eu: number, at: "storre" | "mindre", typ: Skotyp, par: Fotpar | null): Byte<T> | null {
  const ordnade = [...storlekar].sort((a, b) => a.eu - b.eu);
  const nu = ordnade.find((s) => s.eu === eu);
  const ny = at === "storre" ? ordnade.find((s) => s.eu > eu) : ordnade.findLast((s) => s.eu < eu);
  if (!ny) return null;
  const mm = nu?.matt && ny.matt ? jamforSkor(ny.matt, nu.matt).langd : null;
  const fot = par && ny.matt ? langstaFoten(par).fot : null;
  return { storlek: ny, mm, passning: fot ? bedom(fot, ny.matt!, typ) : null, luft: fot ? luftFramforTan(fot, ny.matt!) : null };
}
