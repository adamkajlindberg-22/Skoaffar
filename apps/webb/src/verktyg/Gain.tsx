"use client";

import { gaIn, oppetKop } from "@kardua/passform";
import { useTranslations } from "next-intl";
import { idag, type Hyllsko } from "@/lib/kund";

/** Så går man in nya skor. Kommer fram två dagar efter att de har kommit hem. */
export function Gain({ sko }: { sko: Hyllsko }) {
  const t = useTranslations("hyllan.gaIn");
  const hur = gaIn(sko, idag());
  if (!hur) return null;
  return (
    <div>
      <p className="stark">{t("rubrik")}</p>
      <p>{t(hur)}{oppetKop(sko, idag()) && ` ${t("skaver")}`}</p>
    </div>
  );
}
