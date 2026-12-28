import { snorningar, type Snorningsnamn } from "@kardua/passform";

/** Samma ordning som på sajten: det vanligaste besväret först. */
export const ordning: readonly Snorningsnamn[] = ["halen", "vrist", "rak", "framfot", "stortan", "vanlig"];
export const arSnorning = (s: string | undefined): s is Snorningsnamn => !!s && s in snorningar;
/** Stegen i beskrivningen. Efter dragen kommer öglorna, om de finns, och knuten. */
export const antalSteg = (n: Snorningsnamn): number => snorningar[n].steg.length + (snorningar[n].oglor ? 1 : 0) + 1;
