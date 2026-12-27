"use client";

import { useLocale } from "next-intl";
import { useParams } from "next/navigation";
import type { ComponentProps } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import css from "./Sprakval.module.css";

/** Samma sida på det andra språket. Sidans egna delar (kategori, sko, guide) följer med. */
export function Sprakval({ etikett }: { etikett: string }) {
  const sprak = useLocale();
  const pathname = usePathname();
  const { locale: _, rest, ...params } = useParams();
  const href = (rest ? "/" : { pathname, params }) as ComponentProps<typeof Link>["href"];
  return (
    <div className={css.sprak} role="group" aria-label={etikett}>
      {([["sv", "Svenska, SEK"], ["en", "English, SEK"]] as const).map(([kod, namn]) => (
        <Link key={kod} href={href} locale={kod} lang={kod} hrefLang={kod} replace scroll={false} prefetch={false} aria-current={sprak === kod ? "true" : undefined}>{namn}</Link>
      ))}
    </div>
  );
}
