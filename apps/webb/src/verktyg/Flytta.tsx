"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { renderSVG } from "uqr";
import { getPathname } from "@/i18n/navigation";
import type { Sprakkod } from "@/i18n/routing";
import { dela } from "@/lib/dela";
import { lasFlytt, skrivFlytt } from "@/lib/flytt";
import { kundforrad, type Kund } from "@/lib/kund";
import { slaIhop } from "@/lib/slaihop";
import css from "./Flytta.module.css";
import v from "./Verktyg.module.css";

/** Längre än så blir koden för tät för en vanlig kamera. */
const LANGST_KOD = 1300;

/** Ta med mått, hylla och smak till en annan enhet, utan konto. */
export function Flytta() {
  const t = useTranslations("konto.flytta");
  const sprak = useLocale() as Sprakkod;
  const [lank, sattLank] = useState<string | null>(null);
  const [svar, sattSvar] = useState<"kopierad" | "fel" | null>(null);
  const gor = async () => {
    const vag = getPathname({ locale: sprak, href: "/konto" });
    return new URL(`${vag}${vag.startsWith("#") ? "?" : "#flytt?"}d=${await skrivFlytt(kundforrad.las())}`, location.href).href;
  };
  return (
    <div className={css.flytta}>
      <h3 className="stark">{t("rubrik")}</h3>
      <p>{t("text")}</p>
      {lank ? (
        <div className={css.kod}>
          {lank.length <= LANGST_KOD && <div role="img" aria-label={t("kod")} dangerouslySetInnerHTML={{ __html: renderSVG(lank, { ecc: "L", border: 0, blackColor: "currentColor", whiteColor: "transparent" }) }} />}
          <div className={v.hog}>
            <p>{t(lank.length <= LANGST_KOD ? "skanna" : "forLang")}</p>
            <button type="button" className="textknapp" onClick={async () => sattSvar(await dela({ title: t("rubrik"), text: t("delaText"), url: lank }))}>{t("skicka")}</button>
          </div>
        </div>
      ) : <button type="button" className="knapp knapp-ram" onClick={async () => sattLank(await gor())}>{t("visa")}</button>}
      <p role="status">{svar && t(svar)}</p>
      <p className="liten tyst">{t("privat")}</p>
    </div>
  );
}

/** Det som kom med länken. Inget sparas förrän man säger ja, och det som redan finns här blir kvar. */
export function Flyttat() {
  const t = useTranslations("konto.flytta");
  const [dar, sattDar] = useState<Kund | "trasig" | null>(null);
  const [klart, sattKlart] = useState(false);
  const ruta = useRef<HTMLElement>(null);
  useEffect(() => {
    const las = () => {
      const d = new URLSearchParams(location.hash.split("?")[1] ?? "").get("d");
      if (d) void lasFlytt(d).then((k) => { sattKlart(false); sattDar(k ?? "trasig"); });
    };
    las();
    addEventListener("hashchange", las);
    return () => removeEventListener("hashchange", las);
  }, []);
  useEffect(() => {
    if (!dar) return;
    const id = setTimeout(() => ruta.current?.scrollIntoView({ block: "start" }), 60);
    return () => clearTimeout(id);
  }, [dar]);
  if (!dar) return null;
  const stada = () => history.replaceState(history.state, "", location.href.replace(/(#[^?]*)\?.*$/, (_, h: string) => (h === "#flytt" ? "" : h)));
  return (
    <section ref={ruta} className={css.kom} aria-labelledby="flyttat">
      <h2 className="mellan" id="flyttat">{t(dar === "trasig" ? "trasig" : klart ? "klart" : "kom")}</h2>
      {dar === "trasig" ? <p>{t("trasigText")}</p> : klart ? <p role="status">{t("klartText")}</p> : (
        <>
          <p className="ingress">{t("innehall", { pass: dar.personer.length, skor: dar.hylla.length, gillade: dar.svep.filter((s) => s.ja).length })}</p>
          <div className={v.rad}>
            <button type="button" className="knapp" onClick={() => { kundforrad.skriv(slaIhop(kundforrad.las(), dar)); stada(); sattKlart(true); }}>{t("spara")}</button>
            <button type="button" className="textknapp" onClick={() => { stada(); sattDar(null); }}>{t("nej")}</button>
          </div>
        </>
      )}
    </section>
  );
}
