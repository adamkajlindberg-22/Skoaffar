import { farger } from "@kardua/design";
import { createContext, use, type ReactNode } from "react";

/** Färgernas roller. Dagsljus säljer skon, röntgen visar sanningen inuti den. */
const roller = {
  dag: { botten: farger.kalk, yta: farger.skugga, text: farger.natt, tyst: farger.dis, snore: farger.patio, lank: farger.patio, knapp: farger.patio, knapptext: farger.vit, kant: farger.linje, falt: farger.ram, fel: farger.fel },
  rontgen: { botten: farger.natt, yta: farger.djup, text: farger.kalk, tyst: farger.sken, snore: farger.sken, lank: farger.sken, knapp: farger.kalk, knapptext: farger.natt, kant: farger.dis, falt: farger.ram, fel: farger.hud },
} as const;

export type Ljusnamn = keyof typeof roller;
export type Roller = { [K in keyof (typeof roller)["dag"]]: string };

const Sammanhang = createContext<Roller>(roller.dag);
export const useLjus = () => use(Sammanhang);
export const Ljus = ({ namn, children }: { namn: Ljusnamn; children: ReactNode }) => <Sammanhang value={roller[namn]}>{children}</Sammanhang>;
