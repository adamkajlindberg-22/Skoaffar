"use client";

import type { Brist, Fargnyckel, Sko } from "@kardua/shopify";
import { useLocale, useTranslations } from "next-intl";
import { bcp, skrivTal } from "@/lib/form";
import { iLager } from "@/lib/rad";

const egna: Record<Fargnyckel, true> = { konjak: true, vit: true, svart: true, marin: true, brun: true, vinrod: true, gra: true, gron: true, beige: true };

/** Det kunden bad om som vi inte har, i en mening. Vad butiken har räknas ur skorna, så att texten aldrig lovar fel. */
export function useBristtext(skor: readonly Sko[]) {
  const t = useTranslations("sokning.brist");
  const k = useTranslations("kategori");
  const sprak = useLocale();
  return (b: Brist): string => {
    switch (b.typ) {
      case "last": return t(b.varde);
      /* Färger butiken har, men inte i den sorten kunden bad om. */
      case "farg": return t(b.varde in egna ? "iFargen" : "farg", { farg: t(`farger.${b.varde}`) });
      case "storlek": return t("storlek", { eu: skrivTal(b.varde, sprak) });
      case "pris": return t("pris");
      case "vegan": return t("vegan");
      case "halkfri": return t("halkfri");
      case "damherr": return t("damherr");
      case "sort": {
        const har = [...new Set(skor.filter(iLager).map((s) => s.kategori))].map((x) => k(x).toLocaleLowerCase(sprak));
        const sort = b.varde === "barn" ? t("sorter.barn") : k(b.varde);
        return t("sort", { sort: sprak === "sv" ? sort : sort.toLocaleLowerCase(sprak), har: new Intl.ListFormat(bcp(sprak), { type: "conjunction" }).format(har) });
      }
    }
  };
}
