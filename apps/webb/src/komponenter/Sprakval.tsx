"use client";

import { useLocale } from "next-intl";
import { useParams } from "next/navigation";
import type { ComponentProps } from "react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import css from "./Sprakval.module.css";

/** Samma sida på det andra språket. Sidans egna delar (kategori, sko, guide) följer med. */
export function Sprakval({ etikett }: { etikett: string }) {
  const sprak = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const { locale: _, rest, ...params } = useParams();
  const href = (rest ? "/" : { pathname, params }) as ComponentProps<typeof Link>["href"];
  return (
    <div className={css.sprak} role="group" aria-label={etikett}>
      {([["sv", "Svenska, SEK"], ["en", "English, SEK"]] as const).map(([kod, namn]) => (
        sprak === kod ? <span key={kod} lang={kod} aria-current="true">{namn}</span> : (
          <Link key={kod} href={href} locale={kod} lang={kod} hrefLang={kod} replace scroll={false} prefetch={false} onClick={(e) => {
            /* Svar, filter och valda skor står i adressen. De följer med till det andra språket. */
            const query = Object.fromEntries(new URLSearchParams(location.search));
            if (!Object.keys(query).length || e.metaKey || e.ctrlKey || e.shiftKey) return;
            e.preventDefault();
            router.replace({ ...(typeof href === "string" ? { pathname: href } : href), query } as Parameters<typeof router.replace>[0], { locale: kod, scroll: false });
          }}>{namn}</Link>
        )
      ))}
    </div>
  );
}
