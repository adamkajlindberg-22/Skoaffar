"use client";

import { useTranslations } from "next-intl";
import { useFotpass } from "@/lib/kund";

/** Knappen i fotot. Den som redan har mätt kommer till sina mått. */
export function Borja() {
  const t = useTranslations("fotpasset");
  const pass = useFotpass();
  return <a href="#mat" className="knapp knapp-kalk">{t(pass ? "dina" : "borja")}</a>;
}
