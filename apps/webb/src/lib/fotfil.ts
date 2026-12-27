import type { Sko } from "@kardua/shopify";

/** Innersulan ligger olika högt i olika skor, så foten finns i tre lägen. */
const filer: Partial<Record<Sko["typ"], string>> = { kanga: "fot-kanga", ballerina: "fot-ballerina", loafer: "fot-ballerina" };
export const fotfil = (typ: Sko["typ"]) => filer[typ];
