"use client";

import type { Underlag } from "@kardua/shopify";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { spelaSteg, type Golv } from "@/lib/steg";
import css from "./Horsteg.module.css";

const golv: Partial<Record<Underlag, Golv>> = { kullersten: "kullersten", gata: "kullersten", sno: "sno", inne: "tra" };

/** Fyra steg i skon, på de golv den är gjord för. Ljudet börjar bara när man trycker. */
export function Horsteg({ underlag }: { underlag: Underlag[] }) {
  const t = useTranslations("produkt");
  const [spelar, sattSpelar] = useState<Golv | null>(null);
  const klocka = useRef<ReturnType<typeof setTimeout>>(undefined);
  const val = [...new Set(underlag.flatMap((u) => golv[u] ?? []))];
  if (!val.length) return null;
  const spela = async (g: Golv) => {
    clearTimeout(klocka.current);
    sattSpelar(g);
    klocka.current = setTimeout(() => sattSpelar(null), await spelaSteg(g).catch(() => 0));
  };
  return (
    <div className={css.steg} role="group" aria-label={t("horSteg")}>
      <span className="stark">{t("horSteg")}</span>
      {val.map((g) => <button key={g} type="button" data-spelar={spelar === g || undefined} onClick={() => void spela(g)}><i aria-hidden="true" />{t(`golv.${g}`)}</button>)}
    </div>
  );
}
