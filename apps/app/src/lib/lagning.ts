import { gangerForLagning, kostnadPerGang } from "@kardua/passform";
import { tolkaPris } from "./form";
import type { Hyllsko } from "./kund";

/** Skadorna, och vem som kan göra något åt dem. Samma lista som på sajten. */
export const skador = { klack: "skomakare", hal: "kanske", slapp: "skomakare", som: "skomakare", halkappa: "skomakare", repa: "sjalv", salt: "sjalv", spricka: "sent" } as const;
export type Skada = keyof typeof skador;
export const skadlista = Object.keys(skador) as Skada[];

export interface Lagkalkyl {
  /** Vad skorna har kostat per gång hittills. null när priset eller gångerna saknas. */
  perGang: number | null;
  /** Så många gånger till måste man gå i dem. null tills priset är skrivet. */
  ganger: number | null;
  fel: boolean;
}

/** Är lagningen värd pengarna? Räknas bara på det kunden har skrivit in. */
export function raknaLagning(pris: string, sko: Hyllsko): Lagkalkyl {
  const tolkat = tolkaPris(pris);
  return { perGang: kostnadPerGang(sko), ganger: tolkat.ok && tolkat.kronor ? gangerForLagning(tolkat.kronor, sko) : null, fel: !tolkat.ok };
}

/** Skon som räkningen börjar på: helst den man kom från, annars en med både pris och gånger. */
export const lagsko = (hylla: readonly Hyllsko[], id?: string): Hyllsko | null => {
  const mina = hylla.filter((s) => !s.paVag);
  return mina.find((s) => s.id === id) ?? mina.find((s) => kostnadPerGang(s) !== null) ?? mina[0] ?? null;
};
