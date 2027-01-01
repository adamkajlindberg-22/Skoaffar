"use client";

import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { Link } from "@/i18n/navigation";
import { Skobild } from "@/komponenter/Skobild";
import { Skokort } from "@/komponenter/Skokort";
import { Tradning } from "@/komponenter/Snore";
import { Dela } from "@/komponenter/Dela";
import { Onskelista } from "@/komponenter/Onskelista";
import { Pris } from "@/komponenter/Pris";
import { klass, kortnamn } from "@/lib/form";
import { gilla as sparaGillad, kundforrad, medSvep, useFotpass } from "@/lib/kund";
import type { Skorna } from "@/lib/katalog";
import { skapaForrad, useForrad } from "@/lib/lager";
import { sitter } from "@/lib/passa";
import { smak, valjKort } from "@/lib/smak";
import { medSkor } from "./medSkor";
import css from "./Svep.module.css";
import v from "./Verktyg.module.css";

type Fas = "start" | "svep" | "byt" | "klart";
type Svar = Record<string, boolean>;
interface Omgang { fas: Fas; tva: boolean; vem: 0 | 1; svar: [Svar, Svar]; /** Korten, så att de är desamma om sidan laddas om eller skorna i butiken ändras. */ kort: string[] }

/** Omgången ligger kvar under besöket. Man kan titta på en sko och komma tillbaka, eller ladda om, utan att börja om. */
const omgang = skapaForrad<Omgang>("svep.v2", { fas: "start", tva: false, vem: 0, svar: [{}, {}], kort: [] }, true);
const andra = (f: (o: Omgang) => Partial<Omgang>) => omgang.skriv((o) => ({ ...o, ...f(o) }));

/** Svep. Fotona ligger på gatan. Höger för gilla, vänster för nästa. Två kan svepa ihop. */
export const Svep = medSkor(Svepet, { minst: 4 });

function Svepet({ skor, hela, fel }: Skorna) {
  const t = useTranslations("svep");
  const h = useTranslations("skoval");
  const sprak = useLocale() as "sv" | "en";
  const pass = useFotpass();
  const { tva, vem, svar, ...sparad } = useForrad(omgang);
  /* Innan man börjar visar framsidan bara hur många skor det blir. */
  const kort = useMemo(() => (sparad.fas === "start" ? valjKort(skor) : sparad.kort.flatMap((h) => skor.find((s) => s.handle === h) ?? [])), [skor, sparad.fas, sparad.kort]);
  const [ut, sattUt] = useState<"ja" | "nej" | null>(null);
  const kortet = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; t: number; dx: number } | null>(null);
  const mina = svar[vem];
  const index = kort.filter((x) => x.handle in mina).length;
  const sko = kort.find((x) => !(x.handle in mina));
  /* Har sortimentet ändrats sedan sist kan alla kort redan vara svarade. */
  const fas: Fas = sparad.fas === "svep" && !sko ? "klart" : sparad.fas;

  const borja = (par: boolean) => {
    sattUt(null);
    const svepta = kundforrad.las().svep.map((s) => s.handle);
    omgang.skriv({ fas: "svep", tva: par, vem: 0, svar: [{}, {}], kort: valjKort(skor, { svepta, ...(pass && !par && { sitter: (s) => sitter(s, pass.par) }) }).map((s) => s.handle) });
  };
  const svara = (ja: boolean) => {
    if (!sko || ut) return;
    sattUt(ja ? "ja" : "nej");
    const lugn = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => {
      const nytt = { ...mina, [sko.handle]: ja };
      const sista = index + 1 >= kort.length;
      andra((o) => ({ svar: vem === 0 ? [nytt, o.svar[1]] : [o.svar[0], nytt], ...(sista && { fas: tva && vem === 0 ? "byt" : "klart" }) }));
      sattUt(null);
      /* Varje svep sparas direkt, så att inget försvinner om man slutar mitt i. */
      if (vem === 0) kundforrad.skriv((k) => ({ ...k, svep: medSvep(k.svep, sko.handle, ja) }));
    }, lugn ? 0 : 260);
  };
  const angra = () => {
    const sista = kort.filter((x) => x.handle in mina).at(-1);
    if (!sista) return;
    const { [sista.handle]: _, ...kvar } = mina;
    andra((o) => ({ fas: "svep", svar: vem === 0 ? [kvar, o.svar[1]] : [o.svar[0], kvar] }));
    if (vem === 0) sparaGillad(sista.handle, false);
  };

  useEffect(() => {
    if (fas !== "svep") return;
    const tangent = (e: KeyboardEvent) => {
      /* Alt och Cmd med en pil är webbläsarens bakåt och framåt. */
      if (e.target instanceof HTMLInputElement || e.altKey || e.metaKey || e.ctrlKey) return;
      if (e.key === "ArrowRight") svara(true);
      if (e.key === "ArrowLeft") svara(false);
    };
    window.addEventListener("keydown", tangent);
    return () => window.removeEventListener("keydown", tangent);
  });

  /* Kortet följer fingret direkt, utan omritning. */
  const flytta = (dx: number, dy: number) => {
    const el = kortet.current;
    if (!el) return;
    el.style.setProperty("--dx", `${dx}px`);
    el.style.setProperty("--dy", `${dy * 0.35}px`);
    el.style.setProperty("--vrid", `${dx / 26}deg`);
    el.style.setProperty("--ja", String(Math.min(1, Math.max(0, dx / 110))));
    el.style.setProperty("--nej", String(Math.min(1, Math.max(0, -dx / 110))));
  };
  const ned = (e: PointerEvent<HTMLDivElement>) => {
    if (ut) return;
    drag.current = { x: e.clientX, y: e.clientY, t: e.timeStamp, dx: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.dataset.drar = "";
  };
  const ror = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    d.dx = e.clientX - d.x;
    flytta(d.dx, e.clientY - d.y);
  };
  const upp = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    delete e.currentTarget.dataset.drar;
    if (!d) return;
    const fart = d.dx / Math.max(1, e.timeStamp - d.t);
    if (Math.abs(d.dx) > e.currentTarget.clientWidth * 0.28 || Math.abs(fart) > 0.6) svara(d.dx > 0);
    else flytta(0, 0);
  };

  const gillade = (s: Svar) => kort.filter((x) => s[x.handle]);
  const bada = kort.filter((x) => svar[0][x.handle] && svar[1][x.handle]);
  const domen = smak(gillade(svar[0]), kort.filter((x) => svar[0][x.handle] === false));
  const lista = new Intl.ListFormat(sprak === "sv" ? "sv-SE" : "en-GB", { type: "conjunction" });
  const ord = domen.ord.filter((o) => o !== "snorlosa").map((o) => t(`ord.${o}`));
  const utanSnore = domen.ord.includes("snorlosa");
  const mening = domen.ord.length ? t(utanSnore ? "duSnorlosa" : "du", { ord: ord.length ? `${lista.format(ord)} ` : "" }) : "";

  if (sparad.fas !== "start" && !hela && !fel) return <section className={css.gata} data-miljo="mork"><div className={css.bord}><Tradning text={h("hamtar")} /></div></section>;

  if (fas === "klart") {
    const visa = tva ? bada : gillade(svar[0]);
    return (
      <div className={`innehall ${v.sida}`}>
        <header className={v.topp}>
          <h1 className="rubrik">{tva ? t(bada.length ? "badaRubrik" : "ingaBada") : mening || t("blandat")}</h1>
          <p className="ingress">{tva ? t("badaText", { antal: bada.length, alla: kort.length }) : t("smakText", { antal: visa.length, alla: kort.length })}{!tva && domen.helst && <> {t(`helst.${domen.helst}` as "helst.sneakers")}</>}</p>
          {!tva && visa.length === 0 && <p>{t("ingaGillade")}</p>}
          <div className={v.rad}>
            {visa.length === 0 ? <button type="button" className="knapp" onClick={() => borja(tva)}>{t("omIgen")}</button>
              : pass || tva ? <Link href={{ pathname: "/skor", query: tva ? { urval: visa.map((s) => s.handle).join(","), sitter: 0 } : { gillade: 1, sitter: 0 } }} className="knapp">{t("tillButiken")}</Link>
                : <Link href="/fotpasset" className="knapp">{t("matSen")}</Link>}
            {visa.length > 1 && <Link href={{ pathname: "/jamfor", query: { a: visa[0]!.handle, b: visa[1]!.handle } }} className="textknapp">{t("jamfor", { a: kortnamn(visa[0]!.namn, 18), b: kortnamn(visa[1]!.namn, 18) })}</Link>}
            {tva && visa.length > 0 && <Dela titel={t("dela")} text={t("dela")} href={{ pathname: "/skor", query: { urval: visa.map((s) => s.handle).join(","), sitter: 0 } }} />}
            {visa.length === 0 ? <Link href="/skor" className="textknapp">{t("allaSkor")}</Link> : <button type="button" className="textknapp" onClick={() => borja(tva)}>{t("omIgen")}</button>}
            <button type="button" className="textknapp" onClick={angra}>{t("angra")}</button>
          </div>
        </header>
        <div className={css.lista}>{visa.map((s) => <Skokort key={s.handle} sko={s} />)}</div>
        {!tva && visa.length > 0 && <><Onskelista skor={visa.map((s) => s.handle)} /><p className="liten tyst">{t("sparade")}</p></>}
      </div>
    );
  }

  const nasta = kort.find((x) => x !== sko && !(x.handle in mina));
  return (
    <section className={css.gata} data-miljo="mork" data-fas={fas}>
      <div className={css.foto}><Image src="/bilder/svep.webp" alt="" fill preload sizes="(max-aspect-ratio: 1/1) 180vh, 190vw" quality={86} /></div>
      {fas === "start" && (
        <div className={css.start}>
          <div className="innehall">
            <h1 className="hero-rubrik">{t("rubrik")}</h1>
            <p className="ingress">{t("ingress", { antal: kort.length })}</p>
            <div className={v.rad}>
              <button type="button" className="knapp knapp-kalk" onClick={() => borja(false)}>{t("sjalv")}</button>
              <button type="button" className="knapp knapp-ram" onClick={() => borja(true)}>{t("tva")}</button>
            </div>
          </div>
        </div>
      )}
      {fas === "byt" && (
        <div className={css.start}>
          <div className="innehall">
            <h1 className="hero-rubrik">{t("lamnaOver")}</h1>
            <p className="ingress">{t("lamnaText")}</p>
            <button type="button" className="knapp knapp-kalk" onClick={() => andra(() => ({ vem: 1, fas: "svep" }))}>{t("minTur")}</button>
            <button type="button" className="textknapp" onClick={angra}>{t("angra")}</button>
          </div>
        </div>
      )}
      {fas === "svep" && sko && (
        <div className={css.bord}>
          <h1 className="dold">{t("titel")}</h1>
          <div className={css.hog}>
            {nasta && <div key={nasta.handle} className={klass(css.kort, css.under)} aria-hidden="true"><Skobild bilder={nasta.bilder} ruta={1} alt="" sizes="460px" quality={86} /></div>}
            <div key={sko.handle} ref={kortet} className={css.kort} data-ut={ut ?? undefined} onPointerDown={ned} onPointerMove={ror} onPointerUp={upp} onPointerCancel={() => { drag.current = null; flytta(0, 0); }}>
              <Skobild bilder={sko.bilder} ruta={1} alt={sko.alt[sprak]} sizes="460px" quality={86} draggable={false} preload />
              <span className={css.ja} aria-hidden="true">{t("gilla")}</span>
              <span className={css.nej} aria-hidden="true">{t("nasta")}</span>
            </div>
          </div>
          <div className={css.fot}>
            <p aria-live="polite"><b>{sko.namn}</b> <Pris sko={sko} /><br /><span>{tva && `${t(vem ? "person2" : "person1")}, `}{t("raknare", { nu: index + 1, alla: kort.length })}</span>{index === 0 && <><br /><span>{t("tips")}</span></>}</p>
            <div className={css.knappar}>
              <button type="button" className="knapp knapp-ram" onClick={() => svara(false)}>{t("nasta")}</button>
              <button type="button" className="knapp knapp-kalk" onClick={() => svara(true)}>{t("gilla")}</button>
            </div>
            {index > 0 && <button type="button" className="textknapp" onClick={angra}>{t("angra")}</button>}
          </div>
        </div>
      )}
    </section>
  );
}
