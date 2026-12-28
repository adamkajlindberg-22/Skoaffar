import type { Vard } from "./hylla";

/** Skovård och lagning. Delas av sajten och appen, så att båda ger samma råd. */
export type Syssla = Vard | "rengoring" | "skolj";

/** Vad varje material behöver, viktigast först. Gummi släpper inte in vatten och ska varken krämas eller impregneras. */
export const syslor = {
  lader: ["kram", "impregnering", "rengoring"],
  mocka: ["borste", "impregnering"],
  textil: ["rengoring", "impregnering"],
  gummi: ["skolj"],
} as const satisfies Record<string, readonly Syssla[]>;
export type Vardmaterial = keyof typeof syslor;
export const vardmaterial = Object.keys(syslor) as Vardmaterial[];
export const arVardmaterial = (m: string | null | undefined): m is Vardmaterial => !!m && Object.hasOwn(syslor, m);

/** Den syssla som visas: den man bad om när materialet tål den, annars den viktigaste. */
export const sysslaFor = (material: Vardmaterial, onskad: string | null | undefined): Syssla => (syslor[material] as readonly Syssla[]).find((s) => s === onskad) ?? syslor[material][0];

/** Skadorna, och vem som kan göra något åt dem. */
export const skador = {
  klack: "skomakare", stift: "skomakare", hal: "kanske", slapp: "skomakare", kork: "sjalv",
  som: "skomakare", kedja: "skomakare", repa: "sjalv", salt: "sjalv", spricka: "sent", gummi: "sjalv", hinna: "sjalv",
  halkappa: "skomakare", trang: "skomakare",
} as const;
export type Skada = keyof typeof skador;

/** Var på skon man letar, så att listan går att hitta i. */
export const skadegrupper = {
  sulan: ["klack", "stift", "hal", "slapp", "kork"],
  utanpa: ["som", "kedja", "repa", "salt", "spricka", "gummi", "hinna"],
  inuti: ["halkappa", "trang"],
} as const satisfies Record<string, readonly Skada[]>;

/** Vart man kan gå vidare efter rådet. */
export const vidareFran: Partial<Record<Skada, "kram" | "skolj" | "halen" | "framfot">> = { repa: "kram", salt: "kram", spricka: "kram", hinna: "skolj", halkappa: "halen", trang: "framfot" };
