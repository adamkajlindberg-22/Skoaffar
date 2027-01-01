"use client";

import { ovanform } from "@kardua/design";
import { jamforSkor, langstaFoten } from "@kardua/passform";
import type { Sko } from "@kardua/shopify";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { Dagbild } from "@/komponenter/Skobild";
import { Dela } from "@/komponenter/Dela";
import { Uppifran } from "@/komponenter/Uppifran";
import { useVem } from "@/komponenter/Vems";
import { kortnamn, rada, visaPris } from "@/lib/form";
import { useAdress } from "@/lib/adress";
import type { Skorna } from "@/lib/katalog";
import { useFotpass } from "@/lib/kund";
import { doma, exempelfot, granserna, mattFor, narmast } from "@/lib/passa";
import { skrivFraga } from "@/lib/skrivfraga";
import { MITT } from "@/lib/vitbild";
import { medSkor } from "./medSkor";
import { Skofalt } from "./Valjsko";
import css from "./Verktyg.module.css";
import egen from "./Jamfor.module.css";

/** Två skor i samma skala, ovanpå varandra, med foten i. */
export const Jamfor = medSkor(Jamforelsen, { ur: ["a", "b"], minst: 2 });

function Jamforelsen(skorna: Skorna) {
  const { skor } = skorna;
  const adress = useAdress();
  const startA = adress.get("a"), startB = adress.get("b");
  const t = useTranslations("jamfor");
  const p = useTranslations("passning");
  const alla = useTranslations();
  const sprak = useLocale() as "sv" | "en";
  const pass = useFotpass();
  const vem = useVem();
  const par = pass?.par ?? exempelfot;
  const finns = (h: string | null) => skor.find((s) => s.handle === h)?.handle;
  const [ha, sattA] = useState(finns(startA) ?? skor[0]!.handle);
  const [hb, sattB] = useState(finns(startB) ?? skor.find((s) => s.handle !== (finns(startA) ?? skor[0]!.handle))!.handle);
  const [stl, sattStl] = useState<{ a?: number; b?: number }>({});
  const A = skor.find((s) => s.handle === ha)!;
  const B = skor.find((s) => s.handle === hb)!;
  const vald = (s: Sko, eu?: number) => s.storlekar.find((x) => x.eu === eu) ?? narmast(s, par);
  const sa = vald(A, stl.a);
  const sb = vald(B, stl.b);
  const da = doma(A, sa, par);
  const db = doma(B, sb, par);
  const skillnad = jamforSkor(mattFor(sa), mattFor(sb));
  const fot = langstaFoten(par).fot.langd;
  const skriv = (n: number) => String(n).replace(".", sprak === "sv" ? "," : ".");
  const byt = (vilken: "a" | "b", h: string) => {
    if (vilken === "a") { if (h === hb) sattB(ha); sattA(h); } else { if (h === ha) sattA(hb); sattB(h); }
    sattStl({});
    const nyA = vilken === "a" ? h : h === ha ? hb : ha;
    const nyB = vilken === "b" ? h : h === hb ? ha : hb;
    skrivFraga(`a=${nyA}&b=${nyB}`);
  };
  const mm = (n: number | null, langre: "langre" | "bredare" | "hogre") => (n === null ? t("vetInte") : n === 0 ? t("lika") : t(langre, { namn: kortnamn(n > 0 ? A.namn : B.namn), mm: Math.abs(n) }));
  const inre = (v: number | undefined, raknat: boolean) => (v === undefined ? t("saknas") : `${Math.round(v)}\u00a0mm${raknat ? ` (${t("raknat")})` : ""}`);
  const klack = (s: Sko) => (s.klackMm === null ? t("saknas") : `${s.klackMm}\u00a0mm`);
  const rader: [string, string, string, string?][] = [
    [p("storlek"), skriv(sa.eu), skriv(sb.eu)],
    [t("dom"), sa.matt ? p(da.passning, { storlek: skriv(sa.eu) }) : p("saknas"), sb.matt ? p(db.passning, { storlek: skriv(sb.eu) }) : p("saknas")],
    [t("langd"), inre(mattFor(sa).inreLangd, !sa.matt), inre(mattFor(sb).inreLangd, !sb.matt), mm(skillnad.langd, "langre")],
    [t("bredd"), inre(sa.matt?.inreBredd, false), inre(sb.matt?.inreBredd, false), mm(skillnad.bredd, "bredare")],
    [t("klack"), klack(A), klack(B), mm(A.klackMm === null || B.klackMm === null ? null : A.klackMm - B.klackMm, "hogre")],
    [t("ovandel"), alla(`material.${A.material.ovandel ?? "saknas"}`), alla(`material.${B.material.ovandel ?? "saknas"}`)],
    [t("sula"), alla(`material.${A.material.yttersula ?? "saknas"}`), alla(`material.${B.material.yttersula ?? "saknas"}`)],
    [t("vader"), rada(A.vader.map((v) => alla(`vader.${v}`))) || t("saknas"), rada(B.vader.map((v) => alla(`vader.${v}`))) || t("saknas")],
    [t("pris"), visaPris(sa.pris ?? A.pris, sprak), visaPris(sb.pris ?? B.pris, sprak)],
  ];

  /* Saknas måttet säger vi det. Ritningen är då räknad från storleken, och det räcker inte till en dom. */
  const luft = (s: Sko, matt: boolean, mm: number) => t(!matt ? "utanMatt" : mm < 0 ? "kort" : "luft", { namn: kortnamn(s.namn), mm: Math.abs(mm), min: granserna(s)[0], max: granserna(s)[1] });
  const sitterA = !!sa.matt && da.passning === "sitter";
  const sitterB = !!sb.matt && db.passning === "sitter";
  const utan = !sa.matt || !sb.matt;
  const rubrik = !pass ? t("domRubrik.exempel") : sitterA && sitterB ? t("domRubrik.bada", { vem }) : sitterA || sitterB ? t(utan ? "domRubrik.en" : "domRubrik.a", { a: kortnamn((sitterA ? A : B).namn), vem }) : !sa.matt && !sb.matt ? t("domRubrik.vetInte") : utan ? t("domRubrik.inte", { a: (sa.matt ? A : B).namn, vem }) : t("domRubrik.ingen", { vem });
  const Kolumn = (vilken: "a" | "b", s: Sko, eu: number) => (
    <div className={egen.sko}>
      <Link href={{ pathname: "/skor/[kategori]/[sko]", params: { kategori: s.kategori, sko: s.handle } }} className={egen.bild}><Dagbild key={s.handle} bilder={s.bilder} ruta={1} plats={MITT} alt={s.alt[sprak]} sizes="50vw" quality={86} preload /></Link>
      <div className={egen.val}>
        <Skofalt {...skorna} id={`sko-${vilken}`} etikett={t(vilken === "a" ? "forsta" : "andra")} vald={s.handle} valj={(h) => h && byt(vilken, h)} />
        <div className="falt">
          <label htmlFor={`stl-${vilken}`}>{p("storlek")}</label>
          <select id={`stl-${vilken}`} className="inmatning" value={eu} onChange={(e) => sattStl((x) => ({ ...x, [vilken]: Number(e.target.value) }))}>{s.storlekar.map((x) => <option key={x.eu} value={x.eu}>{skriv(x.eu)}</option>)}</select>
        </div>
      </div>
      <Link href={{ pathname: "/skor/[kategori]/[sko]", params: { kategori: s.kategori, sko: s.handle } }} className={`textknapp ${egen.till}`}>{t("tillSkon", { namn: kortnamn(s.namn) })}</Link>
    </div>
  );

  return (
    <>
      <div className={egen.par}>{Kolumn("a", A, sa.eu)}{Kolumn("b", B, sb.eu)}</div>
      <section className={egen.dom} aria-live="polite">
        <h2 className="mellan">{rubrik}</h2>
        <p className="ingress">{luft(A, !!sa.matt, da.luft)} {luft(B, !!sb.matt, db.luft)}{!pass && <> {p("exempelfot")}</>}</p>
        <div className={css.rad}>
          {!pass && <Link href="/fotpasset" className="knapp">{t("mat")}</Link>}
          <button type="button" className="textknapp" onClick={() => { sattA(hb); sattB(ha); sattStl((x) => ({ a: x.b, b: x.a })); skrivFraga(`a=${hb}&b=${ha}`); }}>{t("byt")}</button>
          <Dela titel={t("titel")} text={`${A.namn}, ${B.namn}`} href={{ pathname: "/jamfor", query: { a: ha, b: hb } }} />
        </div>
      </section>
      <div className={egen.ovan} data-ljus="rontgen">
        <div className={egen.ritning}><Uppifran fot={fot} sko={mattFor(sa).inreLangd} form={ovanform(A.typ, A.material.ovandel)} andra={{ sko: mattFor(sb).inreLangd, form: ovanform(B.typ, B.material.ovandel) }} storlek={sa.eu} matt={false} sizes="(min-width: 1100px) 1000px, 100vw" /></div>
        <div className={egen.rad}>
          <p><i data-hel="" /> {A.namn} {skriv(sa.eu)}</p>
          <p><i /> {B.namn} {skriv(sb.eu)}</p>
          <p className="tyst">{pass ? t("dinFot", { mm: fot }) : p("exempelfot")}</p>
        </div>
      </div>
      <table className={css.tabell}>
        <caption className="dold">{t("rubrik")}</caption>
        <thead><tr><td /><th scope="col">{A.namn}</th><th scope="col">{B.namn}</th></tr></thead>
        <tbody>{rader.map(([rubrik, x, y, s]) => <tr key={rubrik}><th scope="row">{rubrik}{s && <><br /><span className="liten tyst">{s}</span></>}</th><td>{x}</td><td>{y}</td></tr>)}</tbody>
      </table>
    </>
  );
}
