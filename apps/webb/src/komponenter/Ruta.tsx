"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, type ReactNode } from "react";
import css from "./Ruta.module.css";

interface Props {
  oppen: boolean;
  stang: () => void;
  rubrik: string;
  /** hoger: panel från höger på dator, underifrån på mobil. hel: täcker skärmen. mitt: en ruta i mitten. */
  form?: "hoger" | "hel" | "mitt";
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
      document.documentElement.style.overflow = "hidden";
    }
    if (!oppen && d.open) d.close();
    if (!oppen) document.documentElement.style.overflow = "";
    return () => { document.documentElement.style.overflow = ""; };
  }, [oppen]);
  return (
    <dialog ref={ref} className={css.ruta} data-form={form} aria-label={rubrik} onClose={stang} onCancel={(e) => { e.preventDefault(); stang(); }} onPointerDown={(e) => { if (e.target === e.currentTarget) stang(); }}>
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
