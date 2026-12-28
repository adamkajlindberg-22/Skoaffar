import { bristFor, type Brist, type Sko } from "@kardua/shopify";
import { rada, skrivTal, sprak, t, tfri } from "./texter";

/* Samma meningar som sajtens src/komponenter/brist.ts. Vad butiken har räknas ur skorna, så att texten aldrig lovar fel. */
export function bristtext(b: Brist, skor: readonly Sko[]): string {
  switch (b.typ) {
    case "last": return tfri(`sokning.brist.${b.varde}`);
    case "farg":
      /* Färgen finns i butiken, men inte i den sorten kunden bad om. */
      if (skor.some((s) => s.farg === b.varde)) return t("sokning.brist.iFargen", { farg: tfri(`sokning.brist.farger.${b.varde}`) });
      return t("sokning.brist.farg", { farg: tfri(`sokning.brist.farger.${b.varde}`) });
    case "storlek": return t("sokning.brist.storlek", { eu: skrivTal(b.varde) });
    case "pris": return t("sokning.brist.pris");
    case "vegan": return t("sokning.brist.vegan");
    case "halkfri": return t("sokning.brist.halkfri");
    case "damherr": return t("sokning.brist.damherr");
    case "sort": {
      const har = [...new Set(skor.filter((s) => s.storlekar.some((x) => x.iLager)).map((s) => s.kategori))].map((k) => tfri(`kategori.${k}`).toLowerCase());
      const sort = tfri(b.varde === "barn" ? `sokning.brist.sorter.${b.varde}` : `kategori.${b.varde}`);
      return t("sokning.brist.sort", { sort: sprak === "sv" ? sort : sort.toLowerCase(), har: rada(har) });
    }
  }
}

/** Det butikens lista saknar av det kunden skrev, i en mening. */
export function listbrist(alla: readonly Sko[], text: string, visas: readonly Sko[]): string | null {
  const b = bristFor(alla, text, visas);
  return b && bristtext(b, alla);
}
