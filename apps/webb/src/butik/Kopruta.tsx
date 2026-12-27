"use client";

import { bedomBredd, langstaFoten, sifferbredd } from "@kardua/passform";
import type { Sko } from "@kardua/shopify";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Link } from "@/i18n/navigation";
import { Ogla } from "@/komponenter/Snore";
import { Uppifran } from "@/komponenter/Uppifran";
import { leveransdag, visaDag, visaPris } from "@/lib/form";
import { laggIKorgen, useKorg } from "@/lib/korg";
import { useFotpass } from "@/lib/kund";
import { useArKlient } from "@/lib/lager";
import { basta, doma, exempelfot, harMatt } from "@/lib/passa";
import css from "./Kopruta.module.css";

/** Namn, pris, storlek, dom och köp. Storleken som sitter är vald från början när vi känner foten. */
export function Kopruta({ sko, farger }: { sko: Sko; farger: { handle: string; kategori: string; namn: string; farg: Sko["farg"]; vald: boolean }[] }) {
  const t = useTranslations();
  const sprak = useLocale() as "sv" | "en";
  const klient = useArKlient();
  const pass = useFotpass();
  const { jobbar } = useKorg();
  const [vald, valj] = useState<number | null>(null);
  const [klar, sattKlar] = useState(false);
  const [saknar, sattSaknar] = useState(false);
  const [knappSyns, sattSyns] = useState(true);
  const lista = useRef<HTMLDivElement>(null);
  const kopknapp = useRef<HTMLButtonElement>(null);

  const mattfinns = harMatt(sko);
  const forslag = pass ? basta(sko, pass.par) : null;
  const eu = vald ?? forslag?.storlek.eu ?? null;
  const storlek = sko.storlekar.find((s) => s.eu === eu) ?? null;
  const par = pass?.par ?? exempelfot;
  const visad = storlek ?? sko.storlekar.find((s) => s.eu === basta(sko, par, { raknade: true })?.storlek.eu) ?? sko.storlekar[0]!;
  const dom = doma(sko, visad, par);
  const skriv = (n: number) => String(n).replace(".", sprak === "sv" ? "," : ".");
  const luft = dom.luft < 0 ? t("passning.ingenLuft", { mm: -dom.luft }) : t(dom.sida === "hoger" ? "passning.luftHoger" : dom.sida === "vanster" ? "passning.luftVanster" : "passning.luftLika", { mm: dom.luft });
  const breddom = visad.matt ? bedomBredd(langstaFoten(par).fot, visad.matt, sko.typ) : null;
  const bredd = sifferbredd(sko.last);

  useEffect(() => {
    const el = kopknapp.current;
    if (!el) return;
    const o = new IntersectionObserver(([e]) => sattSyns(!!e?.isIntersecting || (e?.boundingClientRect.top ?? 0) > innerHeight));
    o.observe(el);
    return () => o.disconnect();
  }, []);

  const lagg = async () => {
    if (!storlek) {
      sattSaknar(true);
      lista.current?.querySelector<HTMLElement>("button")?.focus();
      return;
    }
    sattKlar(await laggIKorgen(storlek.variantId));
  };
  const piltangent = (e: KeyboardEvent<HTMLDivElement>) => {
    const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const knappar = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("button")];
    knappar[(knappar.indexOf(document.activeElement as HTMLButtonElement) + d + knappar.length) % knappar.length]?.focus();
  };
  const slut = storlek !== null && !storlek.iLager;
  const koptext = !storlek ? t("produkt.valjStorlek") : slut ? t("passning.slut", { storlek: skriv(storlek.eu) }) : t("produkt.lagg", { storlek: skriv(storlek.eu) });

  return (
    <div className={css.kop}>
      <div className={css.namn}>
        <h1 className="rubrik">{sko.namn}</h1>
        <p className={css.pris}>{sko.forePris && <s>{visaPris(sko.forePris, sprak)}</s>} {visaPris(sko.pris, sprak)}</p>
      </div>
      <p className="tyst">{sko.rubrik[sprak]}</p>
      {sko.lagstaPris30 && <p className="liten tyst">{t("produkt.lagsta30", { pris: visaPris(sko.lagstaPris30, sprak) })}</p>}

      {farger.length > 1 && (
        <nav className={css.farger} aria-label={t("produkt.farger")}>
          {farger.map((f) => (
            <Link key={f.handle} href={{ pathname: "/skor/[kategori]/[sko]", params: { kategori: f.kategori, sko: f.handle } }} aria-current={f.vald ? "page" : undefined} aria-label={`${f.namn}, ${t(`farg.${f.farg}`)}`} title={t(`farg.${f.farg}`)} data-farg={f.farg} />
          ))}
        </nav>
      )}

      <div>
        <div className={css.storleksrad}><h2 id="storlek">{t("passning.storlek")}</h2><span className="liten tyst">{t(`passning.last_${sko.last}`)}</span></div>
        <div ref={lista} className={css.storlekar} role="radiogroup" aria-labelledby="storlek" onKeyDown={piltangent} style={{ fontStretch: `${bredd}%` }}>
          {sko.storlekar.map((s, i) => (
            <button key={s.eu} type="button" role="radio" aria-checked={s.eu === eu} tabIndex={s.eu === eu || (eu === null && i === 0) ? 0 : -1} data-slut={!s.iLager || undefined} aria-label={s.iLager ? skriv(s.eu) : t("passning.slut", { storlek: skriv(s.eu) })} onClick={() => { valj(s.eu); sattSaknar(false); sattKlar(false); }}>
              {skriv(s.eu)}
              <Ogla synlig={s.eu === eu} />
            </button>
          ))}
        </div>
      </div>

      <div className={css.dom} data-ljus="rontgen">
        <div className={css.vy}><Uppifran fot={langstaFoten(par).fot.langd} sko={dom.storlek.inreLangd} storlek={visad.eu} matt={false} /></div>
        <div aria-live="polite">
          {mattfinns || visad.matt ? (
            <>
              <p className="stark">{t(`passning.${dom.passning}`, { storlek: skriv(visad.eu) })}. {luft}</p>
              {breddom && <p className="liten">{t(`passning.bredd_${breddom}`)}</p>}
              {forslag?.alternativ && forslag.storlek.eu === visad.eu && <p className="liten">{t("passning.tvaStorlekar", { a: skriv(forslag.storlek.eu), b: skriv(forslag.alternativ.eu) })}</p>}
            </>
          ) : <p className="stark">{t("produkt.saknasMatt")}</p>}
          <p className="liten tyst">{klient && pass ? t(`passning.${visad.matt?.kalla === "uppmatt" ? "uppmatt" : visad.matt?.kalla === "tabell" ? "tabell" : visad.matt ? "leverantor" : "raknad"}`) : t("passning.exempelfot")} {!pass && <Link href="/fotpasset">{t("produkt.matDig")}</Link>}</p>
        </div>
      </div>

      <div className={css.handla}>
        <button ref={kopknapp} type="button" className="knapp knapp-full" disabled={slut || jobbar} onClick={lagg}>{klar ? t("produkt.iKorgen") : koptext}</button>
        {saknar && <p className="fel" role="alert">{t("produkt.valjForst")}</p>}
        <p>{sko.leveransdagar[1] > 0 && klient && `${t("produkt.hosDig", { dag: visaDag(leveransdag(sko.leveransdagar[1]), sprak) })} `}{t("korg.oppetKop")}</p>
      </div>

      <div className={css.fast} data-syns={!knappSyns || undefined} aria-hidden={knappSyns}>
        <button type="button" className="knapp knapp-full" tabIndex={knappSyns ? -1 : 0} disabled={slut || jobbar} onClick={lagg}>{koptext}</button>
      </div>
    </div>
  );
}
