import type { Sko } from "./typer";

type Plats = { vila: { x: number; y: number }; granser: { x: [number, number]; y: [number, number] } };

/** Hur högt upp i fotot skon börjar, i procent. Alla står på samma höjd nertill, men en stövel når mycket längre upp. */
const topp: Record<string, number> = { skaft: 24, hel: 40, stovel: 24, kanga: 40 };

/** Så här mycket av fotots höjd syns när luften ovanför skon kapas. Sneakersen kapas lika mycket uppe och nere, de andra bara uppe. */
const SYNS = 84;

/** Var lampan vilar och hur långt den går att dra, i procent av bilden, så att den alltid ligger på skon. */
export function lampan(sko: { typ: Sko["typ"]; bilder: Pick<Sko["bilder"], "form"> }, kapad = false): Plats {
  const hel = platsen(sko);
  if (!kapad) return hel;
  const y = (v: number) => Math.max(0, Math.round(((v - (sko.typ === "sneaker" ? (100 - SYNS) / 2 : 100 - SYNS)) / SYNS) * 1000) / 10);
  return { vila: { x: hel.vila.x, y: y(hel.vila.y) }, granser: { x: hel.granser.x, y: [y(hel.granser.y[0]), y(hel.granser.y[1])] } };
}

function platsen(sko: Parameters<typeof lampan>[0]): Plats {
  if (sko.typ === "sneaker") return { vila: { x: 65, y: 51 }, granser: { x: [14, 86], y: [30, 58] } };
  return { vila: { x: 58, y: 68 }, granser: { x: [14, 86], y: [topp[sko.bilder.form ?? sko.typ] ?? 50, 78] } };
}
