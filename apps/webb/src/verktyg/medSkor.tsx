"use client";

import { useTranslations } from "next-intl";
import type { ComponentType, ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { Tradning } from "@/komponenter/Snore";
import { UrAdressen, useAdress } from "@/lib/adress";
import { useSkor, type Skorna } from "@/lib/katalog";
import type { Urval } from "@/lib/kort";
import v from "./Verktyg.module.css";

interface Val {
  /** Namnen i adressen som pekar ut en sko. Verktyget väntar tills just den skon är hämtad. */
  ur?: readonly string[];
  /** Så många skor verktyget behöver för att vara till någon hjälp. */
  minst?: number;
  /** Barnen är en del av verktyget och betyder inget utan det. */
  barnenMed?: boolean;
}

/**
 * Ger ett verktyg skorna. Sidan skickar bara de första, och resten hämtas när den visas.
 * Med ur eller minst får verktyget också svar på det som annars måste lösas om och om igen: skon i adressen är inte här än, eller butiken har för få skor.
 */
export function medSkor<P extends Skorna & { children?: ReactNode }>(Verktyg: ComponentType<P>, { ur = [], minst = 0, barnenMed = false }: Val = {}) {
  type Ute = Omit<P, keyof Skorna> & Urval;
  const Inre = ({ skor: forsta, fler, ...resten }: Ute) => {
    const skorna = useSkor({ skor: forsta, fler });
    const adress = useAdress();
    const sokt = ur.some((n) => { const h = adress.get(n); return h && !skorna.skor.some((s) => s.handle === h); });
    const children = barnenMed ? null : (resten as { children?: ReactNode }).children;
    if (sokt && !skorna.hela && !skorna.fel) return <>{children}<Vantar /></>;
    if (skorna.skor.length < minst) return <>{children}{skorna.hela || skorna.fel ? <ForFa /> : <Vantar />}</>;
    return <Verktyg {...(resten as unknown as P)} {...skorna} />;
  };
  if (!ur.length) return Inre;
  return function MedAdress(p: Ute) { return <UrAdressen><Inre {...p} /></UrAdressen>; };
}

function Vantar() {
  const t = useTranslations("skoval");
  return <div className={v.vantar}><Tradning text={t("hamtar")} /></div>;
}

export function ForFa() {
  const t = useTranslations("skoval");
  return <div className={v.hog}><p className="ingress">{t("forFa")}</p><Link href="/skor" className="knapp">{t("tillButiken")}</Link></div>;
}
