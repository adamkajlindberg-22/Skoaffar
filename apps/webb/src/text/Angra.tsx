"use client";

import { useLocale, useTranslations } from "next-intl";
import { useAdress } from "@/lib/adress";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "@/i18n/navigation";
import { Tradning } from "@/komponenter/Snore";
import { synligt } from "@/lib/synligt";
import css from "./Angra.module.css";

const orsaker = ["for_liten", "for_stor", "inte_som_bilden", "fel_vara", "angrade", "annat"] as const;
interface Klart { ordernummer: string; epost: string; id: string | null; kvitto: boolean; tid: string; skor: string }

/** Ångra avtalet här. Två fält räcker, och kvittot kommer direkt. Orsaken frågas efteråt och är frivillig. */
export function Angra() {
  const t = useTranslations("angra");
  const sprak = useLocale();
  const p = useAdress();
  const [skickar, sattSkickar] = useState(false);
  const [fel, sattFel] = useState<{ sort: string; mejl: string | null } | null>(null);
  const [saknas, sattSaknas] = useState<{ ordernummer?: true; epost?: true }>({});
  const [klart, sattKlart] = useState<Klart | null>(null);
  const kvitto = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (klart) kvitto.current?.focus(); }, [klart]);

  const skicka = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = Object.fromEntries(new FormData(form)) as Record<"ordernummer" | "epost" | "namn" | "skor", string>;
    const s = { ...(f.ordernummer.trim().length < 2 ? { ordernummer: true as const } : {}), ...(/^\S+@\S+\.\S+$/.test(f.epost.trim()) ? {} : { epost: true as const }) };
    sattSaknas(s);
    const forst = Object.keys(s)[0];
    if (forst) return (form.elements.namedItem(forst) as HTMLInputElement).focus();
    sattSkickar(true);
    sattFel(null);
    try {
      const r = await fetch("/api/angra", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, epost: f.epost.trim(), sprak }) });
      const d = (await r.json()) as { fel?: string; mejl: string | null } & Klart;
      if (r.ok) sattKlart({ ...d, ordernummer: f.ordernummer.trim(), epost: f.epost.trim(), skor: f.skor.trim() });
      else sattFel({ sort: d.fel ?? "nat", mejl: d.mejl });
    } catch { sattFel({ sort: "nat", mejl: null }); }
    sattSkickar(false);
  };

  if (klart) return <Kvitto klart={klart} rubrik={kvitto} />;
  return (
    <form className={css.form} onSubmit={(e) => void skicka(e)} noValidate>
      <div className="falt">
        <label htmlFor="ordernummer">{t("ordernummer")}</label>
        <input className="inmatning" id="ordernummer" name="ordernummer" defaultValue={p.get("order") ?? ""} autoComplete="off" maxLength={40} required aria-invalid={!!saknas.ordernummer} aria-describedby="ordernummer-h" />
        <p className={saknas.ordernummer ? "liten fel" : "liten tyst"} id="ordernummer-h">{t(saknas.ordernummer ? "ordernummerFel" : "ordernummerHjalp")}</p>
      </div>
      <div className="falt">
        <label htmlFor="epost">{t("epost")}</label>
        <input className="inmatning" id="epost" name="epost" type="email" inputMode="email" autoComplete="email" maxLength={200} required aria-invalid={!!saknas.epost} aria-describedby="epost-h" />
        <p className={saknas.epost ? "liten fel" : "liten tyst"} id="epost-h">{t(saknas.epost ? "epostFel" : "epostHjalp")}</p>
      </div>
      <div className="falt">
        <label htmlFor="skor">{t("skor")}</label>
        <input className="inmatning" id="skor" name="skor" defaultValue={p.get("skor") ?? ""} autoComplete="off" maxLength={300} aria-describedby="skor-h" />
        <p className="liten tyst" id="skor-h">{t("skorHjalp")}</p>
      </div>
      <div className="falt">
        <label htmlFor="namn">{t("namn")}</label>
        <input className="inmatning" id="namn" name="namn" autoComplete="name" maxLength={120} />
      </div>
      {fel && (
        <div ref={synligt} role="alert" className={css.fel}>
          <p className="fel">{t(fel.sort === "falt" ? "fel.falt" : fel.sort === "stangt" ? "fel.stangt" : fel.sort === "tak" ? "fel.tak" : "fel.nat")}</p>
          {fel.mejl && <p>{t("fel.skriv")} <a href={`mailto:${fel.mejl}`}>{fel.mejl}</a></p>}
        </div>
      )}
      {skickar ? <Tradning text={t("skickar")} /> : <button className="knapp" type="submit">{t("bekrafta")}</button>}
      <p className="liten tyst">{t("efter")} <Link href="/frakt-och-retur">{t("lasMer")}</Link></p>
    </form>
  );
}

function Kvitto({ klart, rubrik }: { klart: Klart; rubrik: React.RefObject<HTMLHeadingElement | null> }) {
  const t = useTranslations("angra");
  const [orsak, valj] = useState<string | null>(null);
  const svara = async (o: string) => {
    valj(o);
    await fetch("/api/angra", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: klart.id, orsak: o }) }).catch(() => null);
  };
  return (
    <div className={css.form} data-klart>
      <h2 className="rubrik" tabIndex={-1} ref={rubrik}>{t("klart")}</h2>
      <dl className={css.kvitto}>
        <dt>{t("ordernummer")}</dt><dd>{klart.ordernummer}</dd>
        <dt>{t("galler")}</dt><dd>{klart.skor || t("hela")}</dd>
        <dt>{t("epost")}</dt><dd>{klart.epost}</dd>
        <dt>{t("mottaget")}</dt><dd>{klart.tid}</dd>
      </dl>
      <p>{t(klart.kvitto ? "kvittoMejl" : "kvittoSpara")}</p>
      <button type="button" className="knapp knapp-ram" onClick={() => print()}>{t("skrivUt")}</button>
      {klart.id && (
        <fieldset className={css.orsaker}>
          <legend className="mellan">{t("orsakRubrik")}</legend>
          {orsak ? <p role="status">{t(orsak === "for_liten" || orsak === "for_stor" ? "tackStorlek" : "tack")} {(orsak === "for_liten" || orsak === "for_stor") && <Link href="/skorontgen">{t("rattStorlek")}</Link>}</p>
            : <div className={css.val}>{orsaker.map((o) => <button key={o} type="button" onClick={() => void svara(o)}>{t(`orsak.${o}`)}</button>)}</div>}
        </fieldset>
      )}
    </div>
  );
}
