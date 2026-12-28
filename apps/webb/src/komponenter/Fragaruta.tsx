import { useTranslations } from "next-intl";
import type { CSSProperties } from "react";
import { Link } from "@/i18n/navigation";
import { klass } from "@/lib/form";
import css from "./Fragaruta.module.css";

/** Rutan bland skorna där man kan beskriva vad man letar efter i stället. */
export function Fragaruta({ className, over }: { className?: string; /** Hur många kolumner som är lediga när fyra, tre eller två skor får plats i bredd. */ over?: { r4: number; r3: number; r2: number } }) {
  const t = useTranslations("start.skor");
  return (
    <Link href="/fraga" className={klass(css.fraga, className)} {...(over && { "data-r4": over.r4, "data-r3": over.r3, "data-r2": over.r2, style: { "--r4": over.r4, "--r3": over.r3, "--r2": over.r2 } as CSSProperties })}>
      <span className={css.rubrik}>{t("fraga")}</span>
      <span>{t("fragaExempel")}</span>
      <span className="knapp knapp-kalk">{t("fragaKnapp")}</span>
    </Link>
  );
}
