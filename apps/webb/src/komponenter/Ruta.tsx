"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, type ReactNode } from "react";
import css from "./Ruta.module.css";

interface Props {
  oppen: boolean;
  stang: () => void;
  rubrik: string;
  /** hoger: panel från höger på dator, underifrån på mobil. hel: täcker skärmen. film: ett foto från kant till kant, med knappen ovanpå. mitt: en ruta i mitten. */
  form?: "hoger" | "hel" | "film" | "mitt";
  children: ReactNode;
}

/** Dialog byggd på webbläsarens egen, så fokus, Escape och skärmläsare fungerar av sig själva. */
export function Ruta({ oppen, stang, rubrik, form = "hoger", children }: Props) {
  const t = useTranslations("gemensamt");
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (oppen && !d.open) {
      d.showModal();
      /* Webbläsaren ställer sig på den första knappen. Finns det ett fält att skriva i ska markören stå där. */
      d.querySelector<HTMLElement>("[data-fokus]")?.focus();
      /* Rullningslisten får behålla sin plats, annars hoppar sidan i sidled när den försvinner. */
      if (innerWidth > document.documentElement.clientWidth) document.documentElement.style.scrollbarGutter = "stable";
      document.documentElement.style.overflow = "hidden";
    }
    if (!oppen && d.open) d.close();
    if (!oppen) return;
    return () => { document.documentElement.style.overflow = ""; document.documentElement.style.scrollbarGutter = ""; };
  }, [oppen]);
  /* Går man bakåt byter sidan bakom. Då ska rutan inte ligga kvar ovanpå. */
  useEffect(() => {
    if (!oppen) return;
    addEventListener("popstate", stang);
    return () => removeEventListener("popstate", stang);
  }, [oppen, stang]);
  return (
    <dialog ref={ref} className={css.ruta} data-form={form} data-ljus={form === "film" ? "rontgen" : undefined} aria-label={rubrik} onClose={stang} onCancel={(e) => { e.preventDefault(); stang(); }} onPointerDown={(e) => { if (e.target === e.currentTarget) stang(); }}>
      {oppen && (
        <div className={css.inre}>
          <div className={css.topp}>
            <h2 className="mellan">{rubrik}</h2>
            <button type="button" className={css.stang} onClick={stang}>{t("stang")}</button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
