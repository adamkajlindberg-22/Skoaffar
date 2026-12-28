import type { Sko } from "@kardua/shopify";

/** Överkanten på foten och underbenet i en röntgenbild från sidan, som punkter i procent av bilden, och var sulan börjar. */
export interface Fotkant {
  ovan: readonly (readonly [number, number])[];
  sula: number;
}

/* Mätt i bilderna. Byts en bild måste punkterna mätas om. */
export const skons: Fotkant = { ovan: [[11, 40], [14, 0], [37, 0], [40, 36], [50, 44], [62, 50], [74, 54], [78, 57]], sula: 59 };
/* Skorna från skoväggen är fotade på samma sätt allihop. Bara klacken skiljer. */
const vaggens: Fotkant = { ovan: [[14, 66], [16, 0], [38, 0], [42, 60], [52, 66], [66, 73], [80, 77]], sula: 80 };
const medKlack: Fotkant = { ovan: [[17, 56], [23, 0], [48, 0], [50, 52], [60, 66], [70, 74], [81, 78]], sula: 81 };
export const fotkant = (typ: Sko["typ"]): Fotkant => (typ === "sneaker" ? skons : typ === "pump" ? medKlack : vaggens);
export const sockelns: Fotkant = { ovan: [[14, 38], [17, 0], [37, 0], [39, 36], [52, 40], [62, 43.5], [73, 46]], sula: 47 };

/** Är lampans mitt inne i foten? Körs på gränssnittstråden, en gång per bildruta. */
export function iFoten(x: number, y: number, { ovan, sula }: Fotkant): boolean {
  "worklet";
  const forst = ovan[0]!;
  const sist = ovan[ovan.length - 1]!;
  if (x < forst[0] || x > sist[0] || y > sula) return false;
  for (let i = 1; i < ovan.length; i++) {
    const a = ovan[i - 1]!;
    const b = ovan[i]!;
    if (x <= b[0]) return y >= a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
  }
  return false;
}
