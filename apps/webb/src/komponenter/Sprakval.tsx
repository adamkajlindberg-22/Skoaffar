"use client";

import { useLocale } from "next-intl";
import { useParams } from "next/navigation";
import { useTransition } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import css from "./Sprakval.module.css";

export function Sprakval({ etikett }: { etikett: string }) {
  const sprak = useLocale();
  const vag = usePathname();
  const params = useParams();
  const router = useRouter();
  const [byter, starta] = useTransition();
  const byt = (locale: "sv" | "en") => starta(() => {
    /* Sidans egna delar (kategori, sko, guide) följer med till det andra språket. */
    router.replace({ pathname: vag, params } as never, { locale });
  });
  return (
    <div className={css.sprak} role="group" aria-label={etikett} aria-busy={byter}>
      {([["sv", "Svenska, SEK"], ["en", "English, SEK"]] as const).map(([kod, namn]) => (
        <button key={kod} type="button" lang={kod} aria-current={sprak === kod ? "true" : undefined} onClick={() => sprak !== kod && byt(kod)}>{namn}</button>
      ))}
    </div>
  );
}
