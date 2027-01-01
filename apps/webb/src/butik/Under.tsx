"use client";

import type { Sko, Vardvara } from "@kardua/shopify";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Skokort } from "@/komponenter/Skokort";
import { useVem } from "@/komponenter/Vems";
import { visaPris } from "@/lib/form";
import { laggIKorgen } from "@/lib/korg";
import { katalog } from "@/lib/katalog";
import type { Kortsko } from "@/lib/kort";
import { useFotpass } from "@/lib/kund";
import { useForrad } from "@/lib/lager";
import { sitter } from "@/lib/passa";
import { sag, senast } from "@/lib/senast";
import css from "./Under.module.css";

/** Högst två vårdprodukter, och varför just de. */
export function Vardval({ varor }: { varor: Vardvara[] }) {
  const t = useTranslations("produkt");
  const sprak = useLocale() as "sv" | "en";
  const [lagda, satt] = useState<string[]>([]);
  if (!varor.length) return null;
  return (
    <section className={css.vard}>
      <h2 className="mellan">{t("skot")}</h2>
      <ul>
        {varor.slice(0, 2).map((v) => (
          <li key={v.id}>
            <div><p className="stark">{v.namn[sprak]}</p><p className="tyst">{v.varfor[sprak]}</p></div>
            <span className={css.pris}>{visaPris(v.pris, sprak)}</span>
            <button type="button" className="knapp knapp-ram" onClick={async () => { if (await laggIKorgen(v.variantId)) satt((l) => [...l, v.id]); }}>{lagda.includes(v.id) ? t("tillagd") : t("laggTill")}<span className="dold"> {v.namn[sprak]}</span></button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Liknande skor. Har kunden ett fotpass visas bara de som sitter. Sitter ingen visas alla, för den som kom hit från en slutsåld sko ska inte mötas av ingenting. */
export function Liknande({ skor }: { skor: Kortsko[] }) {
  const t = useTranslations("produkt");
  const pass = useFotpass();
  const vem = useVem();
  const sittande = pass ? skor.filter((s) => sitter(s as Sko, pass.par)) : [];
  const visa = (sittande.length ? sittande : skor).slice(0, 4);
  if (!visa.length) return null;
  return (
    <section id="liknande" className="innehall" style={{ paddingBlock: "var(--luft)" }}>
      <h2 className="rubrik" style={{ marginBottom: 32 }}>{sittande.length ? t("liknandeSitter", { vem }) : t("liknande")}</h2>
      <div className={css.rutnat}>{visa.map((s) => <Skokort key={s.handle} sko={s} />)}</div>
    </section>
  );
}

/** Skorna man nyss tittade på, så att man hittar tillbaka. Färgerna av samma sko räknas inte. */
export function Senast({ handle, hoppa }: { handle: string; hoppa: string[] }) {
  const t = useTranslations("produkt");
  const andra = useForrad(senast).skor.filter((h) => h !== handle && !hoppa.includes(h));
  const [skor, sattSkor] = useState<Sko[]>([]);
  const sedda = andra.flatMap((h) => skor.find((s) => s.handle === h) ?? []).slice(0, 4);
  const behovs = andra.length > 0;
  useEffect(() => sag(handle), [handle]);
  /* Hela listan hämtas bara av den som har tittat på något annat. */
  useEffect(() => { if (behovs) katalog().then(sattSkor, () => {}); }, [behovs]);
  if (!sedda.length) return null;
  return (
    <section className="innehall" style={{ paddingBottom: "var(--luft)" }}>
      <h2 className="mellan" style={{ marginBottom: 24 }}>{t("senast")}</h2>
      <div className={css.rutnat}>{sedda.map((s) => <Skokort key={s.handle} sko={s} />)}</div>
    </section>
  );
}
