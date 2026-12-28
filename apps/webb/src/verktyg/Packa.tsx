"use client";

import { behover, packa, type Vaderlage } from "@kardua/passform";
import type { Sko, Underlag } from "@kardua/shopify";
import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { useMemo, type CSSProperties } from "react";
import { Link } from "@/i18n/navigation";
import { bcp } from "@/lib/form";
import { exempelhylla, somPar, tillResa } from "@/lib/hylla";
import { idag, useKund, type Hyllsko } from "@/lib/kund";
import { skapaForrad, useArKlient, useForrad } from "@/lib/lager";
import { piltangent } from "@/lib/rorelse";
import delat from "./Verktyg.module.css";
import css from "./Packa.module.css";

const langder = [1, 2, 7, 14] as const;
const vaderval: Vaderlage[] = ["torrt", "regn", "slask", "minusgrader", "varme"];
const underlagsval: Underlag[] = ["gata", "kullersten", "gras", "sno", "inne"];
/** Platserna på bänken, från väskan och utåt, i procent av fotot. Och hur breda skorna är där. */
const platser = [58, 42.5, 27];
const matt = { lag: { b: 16.6, fot: 20 }, hog: { b: 13.2, fot: 8.4 }, ballerina: { b: 14.6, fot: 17.4 } };

/** Resan ligger kvar under besöket. */
const resan = skapaForrad<{ dagar: number; vader: Vaderlage[]; underlag: Underlag[] }>("resa.v1", { dagar: 2, vader: ["torrt", "minusgrader"], underlag: ["gata"] }, true);

/** Packa. Resan bestämmer, och skorna ställs fram på bänken bredvid väskan. */
export function Packa({ skor }: { skor: Sko[] }) {
  const t = useTranslations("packa");
  const sprak = useLocale();
  const klient = useArKlient();
  const { hylla } = useKund();
  const { dagar, vader, underlag } = useForrad(resan);
  const sattDagar = (d: number) => resan.skriv((r) => ({ ...r, dagar: d }));
  const sattVader = (f: (a: Vaderlage[]) => Vaderlage[]) => resan.skriv((r) => ({ ...r, vader: f(r.vader) }));
  const sattUnderlag = (f: (a: Underlag[]) => Underlag[]) => resan.skriv((r) => ({ ...r, underlag: f(r.underlag) }));
  const exempel = useMemo(() => exempelhylla(skor), [skor]);
  const egna = klient && hylla.length > 0;
  const mina = useMemo(() => (egna ? hylla : exempel).map(tillResa), [egna, hylla, exempel]);
  const val = useMemo(() => packa(mina, { dagar, vader, underlag }), [mina, dagar, vader, underlag]);
  const lista = (ord: string[]) => new Intl.ListFormat(bcp(sprak), { type: "conjunction" }).format(ord);
  const ord = (x: string) => t(`ord.${x}` as "ord.regn");
  const vaxla = <T,>(alla: T[], x: T) => (alla.includes(x) ? alla.filter((y) => y !== x) : [...alla, x]);
  const tomt = !vader.length && !underlag.length;
  const namn = lista(val.par.map((p) => p.sko.namn));
  const fattas = tomt ? [] : [...val.saknas.vader, ...val.saknas.underlag];
  const nu = idag();
  const klarar = (p: (typeof mina)[number]) => [...vader.filter((v) => p.vader.includes(v) || (v === "varme" && p.vader.includes("torrt"))), ...underlag.filter((u) => (p.underlag as string[]).includes(u))].map(ord);

  return (
    <>
      <div className={css.scen}>
        <header className={css.topp}>
          <h1 className="rubrik">{t("rubrik")}</h1>
          <p className="ingress">{t("ingress")}</p>
        </header>
        <div className={css.foto} role="img" aria-label={val.par.length ? t("bank", { namn }) : t("tomBank")}>
          <div className={css.bank}>
            <Image src="/bilder/packa.webp" alt="" fill sizes="(min-width: 64em) 100vw, 140vw" quality={86} preload />
            {val.par.map((p, i) => <Paret key={p.id} sko={p.sko} plats={i} />)}
          </div>
        </div>
        <div className={css.valen}>
          <fieldset className="falt">
            <legend className="etikett">{t("vader")}</legend>
            <div className={delat.val}>{vaderval.map((v) => <button key={v} type="button" aria-pressed={vader.includes(v)} onClick={() => sattVader((a) => vaxla(a, v))}><Vadernamn namn={v} /></button>)}</div>
          </fieldset>
          <fieldset className="falt">
            <legend className="etikett">{t("underlag")}</legend>
            <div className={delat.val}>{underlagsval.map((u) => <button key={u} type="button" aria-pressed={underlag.includes(u)} onClick={() => sattUnderlag((a) => vaxla(a, u))}><Underlagsnamn namn={u} /></button>)}</div>
          </fieldset>
          <fieldset className="falt">
            <legend className="etikett">{t("dagar")}</legend>
            <div className={delat.val} role="radiogroup" aria-label={t("dagar")} onKeyDown={piltangent}>
              {langder.map((d) => <button key={d} type="button" role="radio" aria-checked={d === dagar} tabIndex={d === dagar ? 0 : -1} onClick={() => sattDagar(d)} onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) sattDagar(d); }}>{t(`dag.${d}`)}</button>)}
            </div>
          </fieldset>
        </div>
      </div>
      <div className={`innehall ${delat.under}`}>
        <section className={delat.tva} data-topp="">
          <div className={delat.hog} aria-live="polite">
            <h2 className="rubrik">{tomt ? t("valj") : val.par.length ? <>{t("ta", { namn })} {fattas.length ? t("inteNog", { vad: lista(fattas.map(ord)) }) : t("racker", { antal: val.par.length })}</> : t("inget")}</h2>
            {!egna && <p>{t("exempel")}</p>}
            <Link href="/skohyllan" className="knapp knapp-ram">{t(egna ? "tillHyllan" : "laggTill")}</Link>
          </div>
          <ul className={delat.lista}>
            {val.par.map((p) => {
              const vard = behover(somPar(p.sko), nu);
              return (
                <li key={p.id} className={css.rad}>
                  <span className="stark">{p.sko.namn}</span>
                  <span>{p.id === val.byte ? t("byte") : t("klarar", { vad: lista(klarar(p)) })}{vard && egna && <> <b className="stark">{t(`vard.${vard}`)}</b> <Link href={{ pathname: "/skovard", query: { gor: vard } }}>{t("saGor")}</Link></>}</span>
                </li>
              );
            })}
            {!tomt && [...val.saknas.vader.map((v) => ({ v, fraga: { vader: v } })), ...val.saknas.underlag.map((v) => ({ v, fraga: { underlag: v } }))].map(({ v, fraga }) => (
              <li key={v} className={css.rad}><span>{t("saknas", { vad: ord(v) })}</span><Link href={{ pathname: "/skor", query: fraga }}>{t("seSkor", { vad: ord(v) })}</Link></li>
            ))}
          </ul>
        </section>
        <section className={delat.hog}>
          <h2 className="mellan">{t("rad")}</h2>
          <ol className={css.tips}>{([1, 2, 3] as const).map((n) => <li key={n}>{t(`tips.${n}`)}</li>)}</ol>
        </section>
      </div>
    </>
  );
}

const Vadernamn = ({ namn }: { namn: Vaderlage }) => useTranslations("vader")(namn);
const Underlagsnamn = ({ namn }: { namn: Underlag }) => useTranslations("underlag")(namn);

/** Ett par som ställs på bänken. */
function Paret({ sko, plats }: { sko: Hyllsko; plats: number }) {
  const m = sko.bild && sko.form ? matt[sko.form] : null;
  const fil = sko.bild ?? "/bilder/kartong-fri.webp";
  const egetFoto = fil.startsWith("data:") || (sko.bild !== null && !sko.form);
  return (
    <span className={css.sko} data-foto={egetFoto || undefined} style={{ left: `${platser[plats]}%`, "--b": `${m?.b ?? (egetFoto ? 7 : 12.5)}cqw`, "--fot": `${m?.fot ?? (egetFoto ? 0 : 17.4)}%` } as CSSProperties}>
      {fil.startsWith("data:")
        /* eslint-disable-next-line @next/next/no-img-element -- fotot finns bara i den här webbläsaren */
        ? <img src={fil} alt="" />
        : <Image src={fil} alt="" width={sko.form === "hog" ? 1488 : sko.form === "ballerina" ? 1364 : 1736} height={sko.form === "hog" ? 1036 : sko.form === "ballerina" ? 643 : sko.form ? 700 : 935} sizes="(min-width: 64em) 15vw, 25vw" quality={86} />}
    </span>
  );
}
