"use client";

import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { Tradning } from "@/komponenter/Snore";
import { Sparfel } from "@/komponenter/Sparfel";
import { useAdress } from "@/lib/adress";
import { visaDag, visaPris } from "@/lib/form";
import { kontoforrad, sparaIKontot, useInloggad, useKonto } from "@/lib/konto";
import { kundforrad, tomKund, useKund } from "@/lib/kund";
import { useArKlient } from "@/lib/lager";
import { ordersteg } from "@/lib/order";
import { tomBas } from "@/lib/slaihop";
import { sparaFil } from "@/lib/sparafil";
import { Flytta, Flyttat } from "./Flytta";
import css from "./Konto.module.css";
import v from "./Verktyg.module.css";

interface Order { id: string; nummer: string; datum: string; status: string; lank: string; summa: { belopp: number; valuta: string }; rader: { namn: string; detalj: string | null; antal: number; bild?: string | null }[] }
type Svar = { oppet: boolean; inloggad: false } | { oppet: true; inloggad: true; namn: string | null; epost: string | null; ordrar: Order[] };
const statusar: Record<string, "packas" | "delvis" | "skickad" | "vantar" | "retur" | "avbestalld"> = { CANCELLED: "avbestalld", FULFILLED: "skickad", PARTIALLY_FULFILLED: "delvis", ON_HOLD: "vantar", RESTOCKED: "retur" };

/** Den som redan är inloggad behöver inte läsa hur man loggar in. */
export function Kontoingress() {
  const t = useTranslations("konto");
  return <p className="ingress">{t(useInloggad() ? "ingressInne" : "ingress")}</p>;
}

/** Kontot. Allt går att använda utan, och det som redan är sparat i webbläsaren flyttar med när man loggar in. */
export function Konto() {
  const t = useTranslations("konto");
  const g = useTranslations("gemensamt");
  const sprak = useLocale();
  const p = useAdress();
  const [svar, sattSvar] = useState<Svar | null>(null);
  const [fel, sattFel] = useState<string | null>(p.get("fel"));
  /* Gick inloggningen fel kommer kunden tillbaka hit. Beskedet ligger under fotot och ska synas direkt. */
  const besked = useRef<HTMLParagraphElement>(null);
  useEffect(() => { besked.current?.scrollIntoView({ block: "center" }); }, []);

  const hamta = () => fetch("/api/konto", { cache: "no-store" }).then(async (r) => {
    if (!r.ok) throw new Error(String(r.status));
    const s = (await r.json()) as Svar;
    sattSvar(s);
    if (kontoforrad.las().inloggad !== s.inloggad) kontoforrad.skriv((k) => ({ ...k, inloggad: s.inloggad }));
  }).catch(() => sattFel("nat"));
  useEffect(() => void hamta(), []);

  const loggaUt = async () => {
    const allt = await sparaIKontot();
    const r = await fetch(`/api/konto/ut?till=/${sprak}/${sprak === "sv" ? "konto" : "account"}`, { method: "POST" }).catch(() => null);
    if (!r?.ok) return sattFel("nat");
    /* Det som är sparat i kontot ska inte ligga kvar på en dator som andra använder. Gick det inte att spara får det stå kvar. */
    kontoforrad.skriv({ inloggad: false, sparat: null, bas: tomBas });
    if (allt) kundforrad.skriv(tomKund);
    location.href = ((await r.json()) as { till: string }).till;
  };

  return (
    <div className={css.konto}>
      <Flyttat />
      {fel && <p ref={besked} className="fel" role="alert">{t(fel === "avbruten" ? "fel.avbruten" : fel === "stangt" ? "fel.stangt" : "fel.nat")}</p>}
      {!svar && fel === "nat" && <div className={v.rad}><button type="button" className="knapp knapp-ram" onClick={() => { sattFel(null); void hamta(); }}>{g("forsokIgen")}</button></div>}
      {!svar && !fel && <Tradning text={t("hamtar")} />}
      {svar?.inloggad ? (
        <section className={v.hog} aria-labelledby="ordrar">
          <div className={v.steg}><span>{svar.epost && t("inloggadSom", { epost: svar.epost })}</span><button type="button" className="textknapp" onClick={() => void loggaUt()}>{t("loggaUt")}</button></div>
          {svar.namn && <p className="rubrik">{t("hej", { namn: svar.namn })}</p>}
          <h2 className="mellan" id="ordrar">{t("ordrar")}</h2>
          {svar.ordrar.length === 0 ? <p>{t("ingaOrdrar")} <Link href="/skor">{t("seSkor")}</Link></p> : (
            <ul className={v.lista}>
              {svar.ordrar.map((o) => { const steg = ordersteg(o.datum, o.status); const bilder = o.rader.flatMap((r) => r.bild ?? []); return (
                <li key={o.id} className={css.orderrad}>
                  {bilder.length > 0 && <span className={css.bilder}>{bilder.slice(0, 3).map((b, i) => <span key={i}><Image src={b} alt="" fill sizes="96px" /></span>)}</span>}
                  <span className={css.order}>
                    <b className="stark">{o.rader.map((r) => `${r.namn}${r.detalj ? ` ${r.detalj}` : ""}${r.antal > 1 ? ` × ${r.antal}` : ""}`).join(", ")}</b>
                    <span className="tyst">{o.nummer}, {visaDag(new Date(o.datum), sprak)}. {visaPris(o.summa, sprak)}</span>
                  </span>
                  <span className={v.rad}>
                    <span>{t(`status.${statusar[o.status] ?? "packas"}`)}</span>
                    <a className="textknapp" href={o.lank}>{t(steg.folj ? "folj" : "visaOrder")}</a>
                    {steg.angra ? <Link className="textknapp" href={{ pathname: "/angra", query: { order: o.nummer } }}>{t("angra")}</Link> : o.status !== "CANCELLED" && <Link className="textknapp" href="/reklamation">{t("reklamera")}</Link>}
                  </span>
                </li>
              ); })}
            </ul>
          )}
        </section>
      ) : svar && (
        <section className={v.hog} aria-labelledby="logga">
          <h2 className="mellan" id="logga">{t(svar.oppet ? "loggaRubrik" : "stangtRubrik")}</h2>
          <p>{t(svar.oppet ? "loggaText" : "stangtText")}</p>
          {svar.oppet && <a className="knapp" href={`/api/konto/in?till=/${sprak}/${sprak === "sv" ? "konto" : "account"}`}>{t("loggaIn")}</a>}
          <ul className={css.far}>{(["familj", "hylla", "studio", "ordrar"] as const).map((n) => <li key={n}>{t(`far.${n}`)}</li>)}</ul>
        </section>
      )}
      <Sparat inloggad={svar?.inloggad ?? false} />
    </div>
  );
}

/** Allt som finns sparat, med vägar att hämta ut det och radera det. */
function Sparat({ inloggad }: { inloggad: boolean }) {
  const t = useTranslations("konto");
  const sprak = useLocale();
  const klient = useArKlient();
  const kund = useKund();
  const { sparat } = useKonto();
  const [sakert, fraga] = useState(false);
  const [klart, sattKlart] = useState<"raderat" | "fel" | null>(null);
  const [raderar, sattRaderar] = useState(false);
  const tomt = !kund.personer.length && !kund.hylla.length && !kund.svep.length;

  const hamta = () => {
    void sparaFil(new Blob([JSON.stringify({ hamtat: new Date().toISOString(), ...kund }, null, 2)], { type: "application/json" }), "kardua-min-data.json");
  };
  const radera = async () => {
    if (inloggad) {
      sattRaderar(true);
      sattKlart(null);
      const r = await fetch("/api/konto/data", { method: "DELETE" }).catch(() => null);
      sattRaderar(false);
      if (!r?.ok) return sattKlart("fel");
    }
    kundforrad.skriv(tomKund);
    kontoforrad.skriv((k) => ({ ...k, bas: tomBas }));
    fraga(false);
    sattKlart("raderat");
  };

  return (
    <section className={v.hog} aria-labelledby="sparat">
      <h2 className="mellan" id="sparat">{t(inloggad ? "sparatKonto" : "sparatHar")}</h2>
      {klient && (tomt ? <><p>{t("inget")}</p><div className={v.rad}><Link className="knapp knapp-ram" href="/fotpasset">{t("mat")}</Link><Link className="textknapp" href="/skohyllan">{t("hyllan")}</Link></div></> : (
        <ul className={v.lista}>
          {kund.personer.map((p) => <li key={p.id}><span>{t("pass", { namn: p.namn })}</span><Link className="textknapp" href="/fotpasset">{t("visa")}</Link></li>)}
          {kund.hylla.length > 0 && <li><span>{t("skor", { antal: kund.hylla.length })}</span><Link className="textknapp" href="/skohyllan">{t("visa")}</Link></li>}
          {kund.svep.some((s) => s.ja) && <li><span>{t("gillade", { antal: kund.svep.filter((s) => s.ja).length })}</span><Link className="textknapp" href={{ pathname: "/skor", query: { gillade: 1, sitter: 0 } }}>{t("visa")}</Link></li>}
          {kund.svep.length > 0 && !kund.svep.some((s) => s.ja) && <li><span>{t("svep", { antal: kund.svep.length })}</span><Link className="textknapp" href="/svep">{t("visa")}</Link></li>}
        </ul>
      ))}
      <p className="liten tyst">{inloggad ? (sparat ? t("senast", { tid: new Date(sparat).toLocaleTimeString(sprak === "sv" ? "sv-SE" : "en-GB", { hour: "2-digit", minute: "2-digit" }) }) : t("sparar")) : t("baraHar")}</p>
      <Sparfel />
      {klient && !tomt && (sakert ? (
        <div className={css.sakert}>
          <p className="stark">{t(inloggad ? "sakertKonto" : "sakertHar")}</p>
          <div className={v.rad}><button type="button" className="knapp" disabled={raderar} onClick={() => void radera()}>{t(raderar ? "raderar" : "raderaJa")}</button><button type="button" className="textknapp" disabled={raderar} onClick={() => fraga(false)}>{t("behall")}</button></div>
        </div>
      ) : (
        <div className={v.rad}>
          <button type="button" className="textknapp" onClick={hamta}>{t("hamtaUt")}</button>
          <button type="button" className="textknapp" onClick={() => fraga(true)}>{t("radera")}</button>
          {inloggad && <button type="button" className="textknapp" onClick={() => void sparaIKontot()}>{t("sparaNu")}</button>}
        </div>
      ))}
      {klient && !tomt && !inloggad && <Flytta />}
      <p role="status">{klart && t(klart === "fel" ? "fel.nat" : "raderat")}</p>
    </section>
  );
}
