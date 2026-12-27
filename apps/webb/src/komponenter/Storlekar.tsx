"use client";

import { sifferbredd } from "@kardua/passform";
import type { Sko } from "@kardua/shopify";
import { useLocale, useTranslations } from "next-intl";
import type { Ref } from "react";
import { piltangent } from "@/lib/rorelse";
import { Ogla } from "./Snore";
import css from "./Storlekar.module.css";

interface Props {
  sko: Pick<Sko, "storlekar" | "last">;
  eu: number | null;
  valj: (eu: number) => void;
  /** id på rubriken som hör till raden. */
  etikett: string;
  ref?: Ref<HTMLDivElement>;
}

/** Storlekarna, skrivna lika breda som skons läst. Snöret slår en ögla runt den valda. */
export function Storlekar({ sko, eu, valj, etikett, ref }: Props) {
  const t = useTranslations("passning");
  const sprak = useLocale();
  const skriv = (n: number) => String(n).replace(".", sprak === "sv" ? "," : ".");
  return (
    <div ref={ref} className={css.storlekar} role="radiogroup" aria-labelledby={etikett} onKeyDown={piltangent} style={{ fontStretch: `${sifferbredd(sko.last ?? "normal")}%` }}>
      {sko.storlekar.map((s, i) => (
        <button key={s.eu} type="button" role="radio" aria-checked={s.eu === eu} tabIndex={s.eu === eu || (eu === null && i === 0) ? 0 : -1} data-slut={!s.iLager || undefined} aria-label={s.iLager ? skriv(s.eu) : t("slut", { storlek: skriv(s.eu) })} onClick={() => valj(s.eu)}>
          {skriv(s.eu)}
          <Ogla synlig={s.eu === eu} />
        </button>
      ))}
    </div>
  );
}
