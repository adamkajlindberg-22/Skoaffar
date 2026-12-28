"use client";

import { langstaFoten, lasMatt, skrivMatt, type DeladeMatt } from "@kardua/passform";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { getPathname, Link } from "@/i18n/navigation";
import type { Sprakkod } from "@/i18n/routing";
import { dela } from "@/lib/dela";
import { GRANS_UTAN_KONTO, sparaPerson, useKund, valjPerson, type Person } from "@/lib/kund";
import { useFullt } from "@/lib/oppet";
import { sparaFil } from "@/lib/sparafil";
import egen from "./DelaMatt.module.css";
import css from "./Verktyg.module.css";

/** Skicka måtten till någon som ska köpa skor åt en. */
export function DelaMatt({ person }: { person: Person }) {
  const t = useTranslations("fotpasset");
  const sprak = useLocale() as Sprakkod;
  const [svar, sattSvar] = useState<"kopierad" | "fel" | null>(null);
  const skicka = async () => {
    const vag = getPathname({ locale: sprak, href: "/fotpasset" });
    const url = new URL(`${vag}${vag.startsWith("#") ? "?" : "#matt?"}${skrivMatt(person)}`, location.href).href;
    sattSvar(await dela({ title: t("titel"), text: t("skickaText", { namn: person.namn }), url }));
  };
  const bild = async () => {
    const { ritaFotkort } = await import("@/lib/fotkort");
    const { fot, sida } = langstaFoten(person.par);
    const blob = await ritaFotkort({ foto: "/bilder/fotpass.webp", x: 0.62, y: 0.4, topp: t("klart", { namn: person.namn }), stort: `${fot.langd} mm`, rader: [t("bildRad", { v: person.par.vanster.langd, h: person.par.hoger.langd }), sida === "lika" ? "" : t(`langst.${sida}`, { mm: langstaFoten(person.par).skillnad })] });
    if (blob) await sparaFil(blob, "kardua-fotpass.jpg");
  };
  return (
    <div className={egen.dela}>
      <p>{t("present")}</p>
      <div className={css.rad}>
        <button type="button" className="knapp knapp-ram" onClick={() => void skicka()}>{t("skicka")}</button>
        <button type="button" className="textknapp" onClick={() => void bild()}>{t("sparaBild")}</button>
      </div>
      <p role="status">{svar && t(svar === "kopierad" ? "kopierad" : "delaFel")}</p>
    </div>
  );
}

/** Någon annans mått, ur en länk. Inget sparas förrän man säger ja. */
export function Mottagna({ klar }: { klar?: () => void }) {
  const t = useTranslations("fotpasset");
  const { personer } = useKund();
  const fullt = useFullt(personer.length, GRANS_UTAN_KONTO.personer);
  const [matt, sattMatt] = useState<DeladeMatt | null>(null);
  const [sparad, sattSparad] = useState<{ id: string; namn: string } | null>(null);
  useEffect(() => {
    const las = () => { const q = location.hash.split("?")[1]; if (q) sattMatt(lasMatt(new URLSearchParams(q))); };
    las();
    addEventListener("hashchange", las);
    return () => removeEventListener("hashchange", las);
  }, []);
  /* Den som öppnar länken ska se hälsningen direkt, inte leta efter den. */
  const ruta = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!matt) return;
    const id = setTimeout(() => ruta.current?.scrollIntoView({ block: "start" }), 60);
    return () => clearTimeout(id);
  }, [matt]);
  if (sparad && !matt) {
    return (
      <section className={egen.mottagen} role="status">
        <p className="ingress">{t("mottagen.sparat")}</p>
        <div className={css.rad}><Link href="/skor" className="knapp" onClick={() => valjPerson(sparad.id)}>{t("mottagen.handla", { namn: sparad.namn })}</Link></div>
      </section>
    );
  }
  if (!matt) return null;
  const namn = matt.namn || t("mottagen.utanNamn");
  const stang = () => { history.replaceState(history.state, "", location.href.replace(/(#[^?]*)\?.*$/, (_, h: string) => (h === "#matt" ? "" : h))); sattMatt(null); };
  return (
    <section ref={ruta} className={egen.mottagen} aria-labelledby="mottagen">
      <h2 className="mellan" id="mottagen">{t("mottagen.rubrik", { namn })}</h2>
      <p className="ingress">{t("mottagen.text", { v: matt.par.vanster.langd, h: matt.par.hoger.langd })}</p>
      {fullt ? <p>{t("familjKonto")} <Link href="/konto">{t("tillKonto")}</Link></p> : (
        <div className={css.rad}>
          <button type="button" className="knapp" onClick={() => { const egna = personer.length > 0; const id = sparaPerson({ namn, par: matt.par }, { valj: !egna }); if (egna) sattSparad({ id, namn }); stang(); klar?.(); }}>{t("mottagen.spara", { namn })}</button>
          <button type="button" className="textknapp" onClick={stang}>{t("mottagen.nej")}</button>
        </div>
      )}
    </section>
  );
}
