"use client";

import { bristFor, sokLista, sokNara, type Sko } from "@kardua/shopify";
import { useTranslations } from "next-intl";
import { useCallback, useDeferredValue, useEffect, useMemo, useState, type MouseEvent } from "react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { katalog } from "@/lib/katalog";
import { useForrad } from "@/lib/lager";
import { horRop } from "@/lib/ropa";
import { senast } from "@/lib/senast";
import { sorter, sorterI } from "@/lib/sorter";
import { sokVerktyg } from "@/lib/verktygsok";
import { useBristtext } from "./brist";
import { Ruta } from "./Ruta";
import { Skokort } from "./Skokort";
import { Sorter } from "./Sorter";
import css from "./Sokruta.module.css";
import { Tradning } from "./Snore";

/** Fler än så visas i butiken, där det går att filtrera. */
const FLEST = 8;

export function Sokruta() {
  const t = useTranslations("sokning");
  const v = useTranslations("skoval");
  const [oppen, satt] = useState(false);
  const [text, sattText] = useState("");
  const [skor, sattSkor] = useState<Sko[] | null>(null);
  const [fel, sattFel] = useState(false);
  const router = useRouter();
  const vag = usePathname();
  const hamta = useCallback(() => { sattFel(false); katalog().then(sattSkor, () => sattFel(true)); }, []);
  const sen = useDeferredValue(text);

  useEffect(() => {
    const oppna = () => { satt(true); hamta(); };
    const tangent = (e: KeyboardEvent) => {
      const falt = (e.target as HTMLElement | null)?.closest("input, textarea, select, [contenteditable]");
      if ((e.key === "/" && !falt) || (e.key === "k" && (e.metaKey || e.ctrlKey))) { e.preventDefault(); oppna(); }
    };
    const slutaHora = horRop("kardua:sok", oppna);
    addEventListener("keydown", tangent);
    return () => { slutaHora(); removeEventListener("keydown", tangent); };
  }, [hamta]);
  const [forraVag, sattForra] = useState(vag);
  if (forraVag !== vag) { sattForra(vag); satt(false); }

  /* Från en sko till en annan är det samma sorts sida, och då märks inte bytet ovan. Öppnas skon i en ny flik får rutan ligga kvar. */
  const valt = (e: MouseEvent) => { if ((e.target as Element).closest("a") && !e.metaKey && !e.ctrlKey && !e.shiftKey) satt(false); };

  const traffar = useMemo(() => (skor && sen.trim().length > 1 ? sokLista(skor, sen) : null), [skor, sen]);
  const brist = useMemo(() => (skor && traffar ? bristFor(skor, sen, traffar) : null), [skor, sen, traffar]);
  const bristtext = useBristtext(skor ?? []);
  const nara = useMemo(() => (skor && traffar && !traffar.length ? sokNara(skor, sen) : null), [skor, sen, traffar]);
  const hittade = useMemo(() => sokVerktyg(sen, (n) => `${t(`verktygsnamn.${n}`)} ${t(`verktygsord.${n}`)}`).slice(0, 4), [sen, t]);
  const sedda = useForrad(senast).skor.flatMap((h) => skor?.find((s) => s.handle === h) ?? []).slice(0, 4);
  const forslag = [t("forslag1"), t("forslag2"), t("forslag3")];

  return (
    <Ruta oppen={oppen} stang={() => satt(false)} rubrik={t("rubrik")} form="hel">
      <form role="search" className={css.form} onSubmit={(e) => { e.preventDefault(); if (text.trim()) { satt(false); router.push({ pathname: "/skor", query: { q: text.trim() } }); } }}>
        <label htmlFor="sok" className="dold">{t("etikett")}</label>
        {/* Rutan öppnas för att skriva i, så markören ska stå här. Se Ruta. */}
        <input id="sok" type="search" data-fokus="" autoComplete="off" enterKeyHint="search" maxLength={300} placeholder={t("platshallare")} value={text} onChange={(e) => sattText(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); satt(false); } }} />
      </form>
      {!text.trim() && (
        <div className={css.forslag}>
          <p className="tyst">{t("tipsa")}</p>
          <ul>{forslag.map((f) => <li key={f}><button type="button" onClick={() => sattText(f)}>{f}</button></li>)}</ul>
          {sedda.length > 0 && <section className={css.sedda}><h3 className="tyst">{t("sedda")}</h3><div className={css.rutnat} onClick={valt}>{sedda.map((s) => <Skokort key={s.handle} sko={s} />)}</div></section>}
          <nav aria-label={t("sorter")}><Sorter sorter={skor ? sorterI(skor) : sorter} gor={() => satt(false)} /></nav>
          <nav className={css.genvagar} aria-label={t("genvagar")}>
            <p className="tyst">{t("genvagar")}</p>
            <ul>
              {([["/skor", "allaSkor"], ["/fotpasset", "mat"], ["/verktyg", "verktyg"], ["/konto", "konto"], ["/kundservice", "hjalp"]] as const).map(([vagen, n]) => <li key={n}><Link href={vagen} onClick={() => satt(false)}>{t(n)}</Link></li>)}
            </ul>
          </nav>
        </div>
      )}
      {hittade.length > 0 && (
        <nav className={css.genvagar} aria-label={t("verktyg")}>
          <p className="tyst">{t("verktyg")}</p>
          <ul>{hittade.map(([n, vagen]) => <li key={n}><Link href={vagen} onClick={() => satt(false)}>{t(`verktygsnamn.${n}`)}</Link></li>)}</ul>
        </nav>
      )}
      {fel && <p className="fel" role="alert">{t("fel")} <button type="button" className="textknapp" onClick={hamta}>{v("igen")}</button></p>}
      {text.trim().length > 1 && !skor && !fel && <Tradning text={t("letar")} />}
      {traffar && (traffar.length > 0 || nara || !hittade.length) && (
        <div className={css.traffar}>
          {(traffar.length > 0 || !nara) && <p role="status" className="tyst">{t("antal", { antal: traffar.length })}</p>}
          {brist && <p>{bristtext(brist)}</p>}
          {traffar.length > 0
            ? <>
                <div className={css.rutnat} onClick={valt}>{traffar.slice(0, FLEST).map((sko) => <Skokort key={sko.handle} sko={sko} />)}</div>
                {traffar.length > FLEST && <Link href={{ pathname: "/skor", query: { q: text.trim() } }} className="knapp knapp-ram" onClick={() => satt(false)}>{t("visaAlla", { antal: traffar.length })}</Link>}
              </>
            : <p className="ingress" role={nara ? "status" : undefined}>{t("inga")} <Link href={{ pathname: "/fraga", query: { q: text.trim() } }} onClick={valt}>{t("fragaOss")}</Link></p>}
          {nara && <><p className="stark">{t("nara")}</p><div className={css.rutnat} onClick={valt}><Skokort sko={nara} /></div></>}
        </div>
      )}
    </Ruta>
  );
}
