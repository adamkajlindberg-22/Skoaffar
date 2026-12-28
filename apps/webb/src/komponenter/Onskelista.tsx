"use client";

import { lasOnskan, skrivOnskan, type Onskan } from "@kardua/passform";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { getPathname, Link } from "@/i18n/navigation";
import type { Sprakkod } from "@/i18n/routing";
import { dela } from "@/lib/dela";
import { useFotpass } from "@/lib/kund";
import css from "./Onskelista.module.css";

/** Skicka skorna man har gillat till den som ska köpa dem. Måtten följer med, så att storleken blir rätt. */
export function Onskelista({ skor }: { skor: string[] }) {
  const t = useTranslations("onskelista");
  const g = useTranslations("gemensamt");
  const sprak = useLocale() as Sprakkod;
  const pass = useFotpass();
  const [svar, sattSvar] = useState<"kopierad" | "fel" | null>(null);
  const skicka = async () => {
    const vag = getPathname({ locale: sprak, href: { pathname: "/skor", query: { urval: skor.slice(0, 24).join(","), sitter: 0 } } });
    const url = new URL(`${vag}${vag.startsWith("#") ? "&" : "#lista?"}${skrivOnskan(pass)}`, location.href).href;
    sattSvar(await dela({ title: t("titel"), text: t("titel"), url }));
  };
  return (
    <div className={css.lista}>
      <p><span className="stark">{t("fraga")}</span> {t(pass ? "medMatt" : "utanMatt")}</p>
      <div className={css.knappar}>
        <button type="button" className="knapp knapp-ram" onClick={() => void skicka()}>{t("skicka")}</button>
        {!pass && <Link href="/fotpasset" className="textknapp">{t("matForst")}</Link>}
      </div>
      <p role="status" className={svar === "fel" ? "fel" : "liten tyst"}>{svar && g(svar === "fel" ? "delaFel" : "delad")}</p>
    </div>
  );
}

/** Önskelistan någon har skickat, ur länken man öppnade. */
export function useOnskan(): Onskan | null {
  const [lista, satt] = useState<Onskan | null>(null);
  useEffect(() => {
    const las = () => { const q = location.hash.split("?")[1]; satt(q ? lasOnskan(new URLSearchParams(q)) : null); };
    las();
    addEventListener("hashchange", las);
    return () => removeEventListener("hashchange", las);
  }, []);
  return lista;
}
