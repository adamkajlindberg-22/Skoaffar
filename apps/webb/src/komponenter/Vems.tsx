"use client";

import { useTranslations } from "next-intl";
import { klass } from "@/lib/form";
import { useFotpass, useKund, useVems, valjPerson } from "@/lib/kund";
import css from "./Vems.module.css";

/** "dig", eller namnet när man har valt någon annans fötter. */
export function useVem(): string {
  const t = useTranslations("passning");
  const namn = useVems();
  return namn === "Du" || namn === "You" ? t("dig") : namn;
}

/** Vems fötter vi räknar på. Syns först när det finns fler än ett fotpass. */
export function Vems({ className }: { className?: string }) {
  const t = useTranslations("passning");
  const { personer } = useKund();
  const pass = useFotpass();
  if (personer.length < 2 || !pass) return null;
  return (
    <label className={klass(css.vems, className)}>
      <span>{t("vems")}</span>
      <select value={pass.id} onChange={(e) => valjPerson(e.target.value)}>{personer.map((p) => <option key={p.id} value={p.id}>{p.namn}</option>)}</select>
    </label>
  );
}
