import type { Tillfalle } from "@kardua/shopify";

/** Ett miljöfoto per tillfälle, och punkten som alltid ska synas. */
export const tillfallefoto: Record<Tillfalle, [src: string, fokus: string]> = {
  regn: ["/bilder/regn.webp", "50% 66%"],
  kontor: ["/bilder/kontor.webp", "76% 82%"],
  fest: ["/bilder/dans.webp", "72% 84%"],
  lopning: ["/bilder/plats-kullersten.webp", "50% 60%"],
  skog: ["/bilder/backe-par.webp", "66% 56%"],
  sommar: ["/bilder/omvag-par.webp", "64% 72%"],
  hemma: ["/bilder/torg-par.webp", "66% 72%"],
};
