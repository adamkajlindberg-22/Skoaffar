import type { Sko } from "@kardua/shopify";

/** Var skorna står i det breda fotot. Där beskärs bilden i en hög ruta. */
const parfokus: Partial<Record<Sko["kategori"], string>> = { sneakers: "64% 72%", kangor: "66% 54%", ballerinor: "68% 66%" };
export const fokusFor = (sko: Pick<Sko, "kategori" | "bilder">) => (sko.bilder.par === sko.bilder.kort ? "50% 72%" : (parfokus[sko.kategori] ?? "50% 60%"));
