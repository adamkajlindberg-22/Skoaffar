"use client";

import { sokLista, sorterI, type Kategori, type Sko, type Sprak } from "@kardua/shopify";
import { useLocale, useTranslations } from "next-intl";
import { useDeferredValue, useMemo, useState } from "react";
import { Skobild } from "@/komponenter/Skobild";
import { Tradning } from "@/komponenter/Snore";
import { useGillade } from "@/lib/kund";
import { useForrad } from "@/lib/lager";
import type { Skorna } from "@/lib/katalog";
import { senast } from "@/lib/senast";
import css from "./Skolista.module.css";

/** Så många visas på en gång. */
const STEG = 24;
/** Är skorna färre än så behövs varken sökfält eller sorter. */
const FA = 12;

interface Props extends Skorna { vald?: string | null; valj: (sko: Sko) => void }

/** Alla skor att välja bland, med sökning. De man har gillat eller nyss tittat på ligger först. */
export function Skolista({ skor, hela, fel, igen, vald, valj }: Props) {
  const t = useTranslations("skoval");
  const k = useTranslations("kategori");
  const sprak = useLocale() as Sprak;
  const gillade = useGillade();
  const sedda = useForrad(senast).skor;
  const [text, sattText] = useState("");
  const [sort, sattSort] = useState<Kategori | "">("");
  const [antal, sattAntal] = useState(STEG);
  const sen = useDeferredValue(text).trim();
  const sorter = useMemo(() => sorterI(skor), [skor]);
  const ordnade = useMemo(() => {
    const forst = new Set([...sedda, ...gillade]);
    const mina = [...forst].flatMap((h) => skor.find((s) => s.handle === h) ?? []);
    return [...mina, ...skor.filter((s) => !forst.has(s.handle))];
  }, [skor, sedda, gillade]);
  const visa = useMemo(() => {
    const iSorten = sort ? ordnade.filter((s) => s.kategori === sort) : ordnade;
    if (!sen) return iSorten;
    /* Namnet går före beskrivningen: den som skriver "Backe" vill ha Backe. */
    const namnet = iSorten.filter((s) => s.namn.toLowerCase().includes(sen.toLowerCase()));
    return [...new Set([...namnet, ...sokLista(iSorten, sen)])];
  }, [ordnade, sort, sen]);
  return (
    <div className={css.lista}>
      {(skor.length > FA || !hela) && (
        <div className={css.sok} role="search">
          <label className="dold" htmlFor="skolistsok">{t("sok")}</label>
          <input id="skolistsok" type="search" className="inmatning" autoComplete="off" enterKeyHint="search" maxLength={100} placeholder={t("sok")} value={text} onChange={(e) => { sattText(e.target.value); sattAntal(STEG); }} />
          {sorter.length > 1 && (
            <select className="inmatning" aria-label={t("sort")} value={sort} onChange={(e) => { sattSort(e.target.value as Kategori | ""); sattAntal(STEG); }}>
              <option value="">{t("allaSorter")}</option>
              {sorter.map((x) => <option key={x} value={x}>{k(x)}</option>)}
            </select>
          )}
        </div>
      )}
      <p className="dold" role="status">{hela ? t("antal", { antal: visa.length }) : ""}</p>
      <ul className={css.skor}>
        {visa.slice(0, antal).map((s) => (
          <li key={s.handle}>
            <button type="button" aria-pressed={vald === undefined ? undefined : s.handle === vald} onClick={() => valj(s)}>
              <span className={css.bild}><Skobild bilder={s.bilder} ruta={1} alt="" sizes="(min-width: 47.5em) 220px, 46vw" quality={86} /></span>
              <span className={css.namn}>{s.namn}</span>
              {/* Två skor kan heta likadant. Då är det här som skiljer dem åt. */}
              <span className={`liten tyst ${css.detalj}`}>{s.rubrik[sprak]}</span>
            </button>
          </li>
        ))}
      </ul>
      {hela && !visa.length && <p>{t("inga")}</p>}
      {!hela && !fel && <Tradning text={t("hamtar")} />}
      {fel && <p>{t("fel")} <button type="button" className="textknapp" onClick={igen}>{t("igen")}</button></p>}
      {visa.length > antal && <button type="button" className="knapp knapp-ram" onClick={() => sattAntal((n) => n + STEG)}>{t("fler", { antal: Math.min(STEG, visa.length - antal) })}</button>}
    </div>
  );
}
