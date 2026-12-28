"use client";

import type { Brist, Kategori, Sko } from "@kardua/shopify";
import { useLocale, useTranslations } from "next-intl";
import { bcp, skrivTal } from "@/lib/form";
import { iLager } from "@/lib/rad";

/** Det kunden bad om som vi inte har, i en mening. Vad butiken har räknas ur skorna, så att texten aldrig lovar fel. */
export function useBristtext(skor: readonly Sko[]) {
  const t = useTranslations("sokning.brist");
  const k = useTranslations("kategori");
  const sprak = useLocale();
  return (b: Brist): string => {
    switch (b.typ) {
      case "last": return t(b.varde);
      case "farg": return t("farg", { farg: t(`farger.${b.varde}`) });
      case "storlek": return t("storlek", { eu: skrivTal(b.varde, sprak) });
      case "pris": return t("pris");
      case "sort": {
        const har = [...new Set(skor.filter(iLager).map((s) => s.kategori))].map((x) => k(x).toLocaleLowerCase(sprak));
        const sort = b.varde === "barn" || b.varde === "sandaler" || b.varde === "tofflor" || b.varde === "gummistovlar" ? t(`sorter.${b.varde}`) : k(b.varde as Kategori);
        return t("sort", { sort: sprak === "sv" ? sort : sort.toLocaleLowerCase(sprak), har: new Intl.ListFormat(bcp(sprak), { type: "conjunction" }).format(har) });
      }
    }
  };
}
