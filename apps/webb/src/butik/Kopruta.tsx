"use client";

import { ovanform } from "@kardua/design";
import { bedomBredd, bredasteFoten, iAndraLander, langstaFoten } from "@kardua/passform";
import type { Sko } from "@kardua/shopify";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { Dela } from "@/komponenter/Dela";
import { Gilla } from "@/komponenter/Gilla";
import { Pris } from "@/komponenter/Pris";
import { Snorhjalp } from "@/komponenter/Snorhjalp";
import { Storlekar } from "@/komponenter/Storlekar";
import { Uppifran } from "@/komponenter/Uppifran";
import { Vems } from "@/komponenter/Vems";
import { UrAdressen, useAdress } from "@/lib/adress";
import { leveransdag, skrivTal, visaDag, visaPris } from "@/lib/form";
import { laggIKorgen, useKorg } from "@/lib/korg";
import { useFotpass, useKund } from "@/lib/kund";
import { useArKlient } from "@/lib/lager";
import { basta, doma, exempelfot, harMatt, motHyllan, narmast, skonHarSnoren, slutsaldFor } from "@/lib/passa";
import { Battre } from "./Battre";
import { Bevaka } from "./Bevaka";
import { forladda } from "./forladda";
import { Golvet, Golvknapp } from "./Golvet";
import css from "./Kopruta.module.css";

/** Namn, pris, storlek, dom och köp. Storleken som sitter är vald från början när vi känner foten. */
export function Kopruta({ sko, farger }: { sko: Sko; farger: { handle: string; kategori: string; namn: string; farg: Sko["farg"]; dag: string; vald: boolean; slut: boolean }[] }) {
  const t = useTranslations();
  const sprak = useLocale() as "sv" | "en";
  const klient = useArKlient();
  const pass = useFotpass();
  const { hylla } = useKund();
  const { jobbar, vantar } = useKorg();
  const [vald, valj] = useState<number | null>(null);
  const [lank, sattLank] = useState<Lankad | null>(null);
  /* Andra fötter ger ett nytt förslag. Första gången är passet bara hämtat ur webbläsaren, och då ska storleken i länken stå kvar. */
  const [fotter, sattFotter] = useState(pass?.id);
  if (fotter !== pass?.id) { sattFotter(pass?.id); if (fotter) valj(null); }
  const [klar, sattKlar] = useState(false);
  const [saknar, sattSaknar] = useState(false);
  const [knappSyns, sattSyns] = useState(true);
  const lista = useRef<HTMLDivElement>(null);
  const kopknapp = useRef<HTMLButtonElement>(null);

  const mattfinns = harMatt(sko);
  const forslag = pass ? basta(sko, pass.par) : null;
  /* Kundens egna mått går före storleken som avsändaren hade valt. */
  const eu = vald ?? forslag?.storlek.eu ?? (!pass && lank?.sort === "delad" ? lank.eu : null);
  const onskad = lank?.sort === "onskad" && lank.eu === eu;
  const storlek = sko.storlekar.find((s) => s.eu === eu) ?? null;
  const par = pass?.par ?? exempelfot;
  const visad = storlek ?? narmast(sko, par);
  const dom = doma(sko, visad, par);
  const skriv = (n: number) => String(n).replace(".", sprak === "sv" ? "," : ".");
  const luft = dom.luft < 0 ? t("passning.ingenLuft", { mm: -dom.luft }) : t(!pass ? "passning.luftLika" : dom.sida === "hoger" ? "passning.luftHoger" : dom.sida === "vanster" ? "passning.luftVanster" : "passning.luftLika", { mm: dom.luft });
  const andra = iAndraLander(visad.eu);
  const egen = klient ? motHyllan(hylla, sko, visad) : null;
  /* Är skon smal står det redan i domen. */
  const breddom = visad.matt && dom.passning !== "smal" ? bedomBredd(bredasteFoten(par), visad.matt, sko.typ) : null;
  const slutBast = pass ? slutsaldFor(sko, pass.par) : null;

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
  const valjStorlek = (n: number) => { valj(n); sattSaknar(false); sattKlar(false); };
  const slut = storlek !== null && !storlek.iLager;
  const heltSlut = !sko.storlekar.some((s) => s.iLager);
  const koptext = heltSlut ? t("produkt.heltSlutKnapp") : !storlek ? t("produkt.valjStorlek") : slut ? t("passning.slut", { storlek: skriv(storlek.eu) }) : t("produkt.lagg", { storlek: skriv(storlek.eu) });

  return (
    <div className={css.kop}>
      <div className={css.namn}>
        <h1 className={sko.namn.length > 34 ? "mellan" : "rubrik"}>{sko.namn}</h1>
        <p className={css.pris}><Pris sko={sko} eu={eu} /></p>
      </div>
      <div className={css.underrad}><p className="tyst">{sko.rubrik[sprak]}</p><span className={css.val}><Gilla handle={sko.handle} namn={sko.namn} /><Dela titel={sko.namn} text={`${sko.namn}, ${sko.rubrik[sprak]}`} href={{ pathname: "/skor/[kategori]/[sko]", params: { kategori: sko.kategori, sko: sko.handle }, ...(storlek && { query: { delad: storlek.eu } }) }} /></span></div>
      {sko.omdomen && <p className={css.betyg}><a href="#omdomen">{t("produkt.betyg", { snitt: skrivTal(sko.omdomen.snitt, sprak), antal: sko.omdomen.antal })}</a></p>}
      {sko.lagstaPris30 && !storlek?.pris && <p className="liten tyst">{t("produkt.lagsta30", { pris: visaPris(sko.lagstaPris30, sprak) })}{sko.forePris && sko.forePris.belopp > sko.lagstaPris30.belopp && ` ${t("produkt.ordinarie", { pris: visaPris(sko.forePris, sprak) })}`}</p>}

      {farger.length > 1 && (
        <nav className={css.farger} aria-label={t("produkt.farger")}>
          {farger.map((f) => (
            <Link key={f.handle} href={{ pathname: "/skor/[kategori]/[sko]", params: { kategori: f.kategori, sko: f.handle }, ...(vald !== null && !f.vald ? { query: { storlek: vald } } : {}) }} aria-current={f.vald ? "page" : undefined} data-farg={f.farg} onPointerEnter={() => forladda(f.dag, "yta")} onFocus={() => forladda(f.dag, "yta")}><i aria-hidden="true" /><span>{f.namn}<span className="tyst">{f.namn.toLocaleLowerCase(sprak).includes(t(`farg.${f.farg ?? "saknas"}`).toLocaleLowerCase(sprak)) ? "" : `, ${t(`farg.${f.farg ?? "saknas"}`).toLocaleLowerCase(sprak)}`}{f.slut && !f.vald && `, ${t("produkt.slutKort")}`}</span></span></Link>
          ))}
        </nav>
      )}

      <div>
        <div className={css.storleksrad}><h2 id="storlek">{t("passning.storlek")}</h2><span className="liten tyst">{t(`passning.last_${sko.last ?? "saknas"}`)}</span></div>
        <Vems />
        <Storlekar ref={lista} sko={sko} eu={eu} valj={valjStorlek} etikett="storlek" />
        {lank?.sort === "delad" && <p className="liten">{t("passning.delad", { storlek: skriv(lank.eu) })}</p>}
        <p className={`liten tyst ${css.andra}`}>{t("passning.andraLander", { eu: skriv(visad.eu), uk: skriv(andra.uk), herr: skriv(andra.usHerr), dam: skriv(andra.usDam) })}</p>
      </div>

      <div className={css.dom} data-ljus="rontgen">
        <div className={css.vy}><Uppifran fot={langstaFoten(par).fot.langd} sko={dom.storlek.inreLangd} form={ovanform(sko.typ, sko.material.ovandel)} storlek={visad.eu} matt={false} /></div>
        <div aria-live="polite">
          {onskad ? <p className="stark">{t("passning.onskad", { storlek: skriv(visad.eu) })}</p> : mattfinns || visad.matt ? (
            <>
              <p className="stark">{!pass && `${t("passning.paExempel", { mm: langstaFoten(par).fot.langd })} `}{t(`passning.${dom.passning}`, { storlek: skriv(visad.eu) })}. {luft}</p>
              {pass && breddom && <p className="liten">{t(`passning.bredd_${breddom}`)}</p>}
              {klient && pass && visad.matt && <Snorhjalp className="liten" snoren={skonHarSnoren(sko)} passning={dom.passning} bredd={breddom} />}
              {klient && slutBast && slutBast.eu !== visad.eu && <p className="liten">{t("passning.slutBast", { storlek: skriv(slutBast.eu) })}</p>}
              {forslag?.alternativ && forslag.storlek.eu === visad.eu && <p className="liten">{t("passning.tvaStorlekar", { a: skriv(forslag.storlek.eu), b: skriv(forslag.alternativ.eu) })}</p>}
              {klient && pass && mattfinns && forslag?.passning !== "sitter" && !slutBast && <Battre sko={sko} par={pass.par} farger={farger.map((f) => f.handle)} />}
            </>
          ) : <p className="stark">{t("produkt.saknasMatt")}</p>}
          {egen && <p className="liten">{t(`passning.egen_${egen.mm > 0 ? "langre" : egen.mm < 0 ? "kortare" : "lika"}`, { mm: Math.abs(egen.mm), namn: egen.namn, eu: skriv(egen.eu), svar: egen.svar })}{egen.raknad && ` ${t("passning.egen_raknad", { namn: egen.namn })}`}</p>}
          <p className="liten tyst">{klient && pass && !onskad ? t(`passning.${visad.matt?.kalla === "uppmatt" ? "uppmatt" : visad.matt?.kalla === "tabell" ? "tabell" : visad.matt ? "leverantor" : "raknad"}`) : null} {!pass && <Link href="/fotpasset">{t("produkt.matDig")}</Link>}</p>
        </div>
      </div>

      <div className={css.handla}>
        <button ref={kopknapp} type="button" className="knapp knapp-full" disabled={slut || heltSlut || jobbar} onClick={lagg}>{vantar === "lagger" ? t("korg.lagger") : klar ? t("produkt.iKorgen") : koptext}</button>
        {heltSlut ? <p>{t("produkt.heltSlut")} <a href="#liknande">{t("produkt.seLiknande")}</a></p> : slut && (
          <p>
            {forslag?.passning === "sitter" && forslag.storlek.eu !== eu && <><button type="button" className="textknapp" onClick={() => valjStorlek(forslag.storlek.eu)}>{t("produkt.sitterOcksa", { storlek: skriv(forslag.storlek.eu) })}</button> </>}
            <Link href={{ pathname: "/skor", query: { storlek: storlek!.eu } }}>{t("produkt.finnsI", { storlek: skriv(storlek!.eu) })}</Link>
          </p>
        )}
        {klient && (slut || heltSlut) && <Bevaka sko={sko} eu={slut ? storlek!.eu : null} />}
        {saknar && <p className="fel" role="alert">{t("produkt.valjForst")}</p>}
        {!heltSlut && !slut && <p>{sko.leveransdagar && klient && `${t("produkt.hosDig", { dag: visaDag(leveransdag(sko.leveransdagar[1]), sprak) })} `}{t("korg.oppetKop")}</p>}
      </div>

      {/* Köpknappen kommer först. Det här är för den som vill titta en gång till. */}
      {sko.modell && <><Golvknapp className={`textknapp ${css.golv}`} /><UrAdressen><Golvet sko={sko} eu={visad.eu} valj={valjStorlek} /></UrAdressen></>}

      <UrAdressen><FranLank storlekar={sko.storlekar.map((s) => s.eu)} valj={valj} lankad={sattLank} /></UrAdressen>

      <div className={css.fast} data-syns={!knappSyns || undefined} aria-hidden={knappSyns}>
        <button type="button" className="knapp knapp-full" tabIndex={knappSyns ? -1 : 0} disabled={slut || heltSlut || jobbar} onClick={lagg}>{koptext}</button>
      </div>
    </div>
  );
}

/** delad: avsändarens val, som bara gäller den som inte har mätt sig. onskad: räknad på fötterna i en önskelista. */
interface Lankad { eu: number; sort: "delad" | "onskad" }

/** Länken hit kan ha storleken med sig. */
function FranLank({ storlekar, valj, lankad }: { storlekar: number[]; valj: (eu: number) => void; lankad: (l: Lankad) => void }) {
  const adress = useAdress();
  const eu = Number(adress.get("storlek"));
  const delad = Number(adress.get("delad"));
  const onskad = adress.get("onskad") !== null;
  const finns = storlekar.includes(eu);
  const fanns = storlekar.includes(delad);
  /* Före första bilden, annars kommer ringen runt storleken först när färgbytet är klart. */
  useLayoutEffect(() => {
    if (finns) { valj(eu); if (onskad) lankad({ eu, sort: "onskad" }); }
    else if (fanns) lankad({ eu: delad, sort: "delad" });
  }, [finns, eu, valj, onskad, fanns, delad, lankad]);
  return null;
}
