import type { Sko } from "@kardua/shopify";

/** Innersulan ligger olika högt i olika skor, så foten finns i tre lägen. */
const filer: Partial<Record<Sko["typ"], string>> = { kanga: "fot-kanga", stovel: "fot-kanga", ballerina: "fot-ballerina", loafer: "fot-ballerina", pump: "fot-ballerina", toffla: "fot-ballerina" };
export const fotfil = (typ: Sko["typ"]) => filer[typ];
