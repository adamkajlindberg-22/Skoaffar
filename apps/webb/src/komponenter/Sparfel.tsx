"use client";

import { useTranslations } from "next-intl";
import { useSparfel } from "@/lib/lager";

/** Säger till när webbläsaren inte kan spara. Annars tror kunden att skorna och måtten finns kvar i morgon. */
export function Sparfel() {
  const t = useTranslations("gemensamt");
  return useSparfel() ? <p className="fel" role="alert">{t("sparfel")}</p> : null;
}
