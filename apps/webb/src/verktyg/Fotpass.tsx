"use client";

import { bastaStorlek, bredasteFoten, fotFranInnersula, fotFranSko, iAndraLander, iCentimeter, inreMatt, langstaFoten, matfel, tolkaBredd, tolkaMatt, utrymme, type Fotpar, type Skotyp } from "@kardua/passform";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { Sparfel } from "@/komponenter/Sparfel";
import { bcp, skrivTal } from "@/lib/form";
import { aterstallPerson, GRANS_UTAN_KONTO, sparaPerson, taBortPerson, useFotpass, useKund, valjPerson, type Person } from "@/lib/kund";
import type { Skorna } from "@/lib/katalog";
import { useArKlient, useForrad } from "@/lib/lager";
import { valjstegen } from "@/lib/valjstegen";
import { useFullt, useOppet } from "@/lib/oppet";
import { piltangent } from "@/lib/rorelse";
import { DelaMatt, Mottagna } from "./DelaMatt";
import { Matband } from "./Matband";
import { medSkor } from "./medSkor";
import { Sitter } from "./Sitter";
import { Skofalt } from "./Valjsko";
import css from "./Verktyg.module.css";

type Fas = "visa" | "vanster" | "hoger" | "namn" | "sko";
type Satt = "tajt" | "sitter" | "rymlig";
const typer = Object.keys(utrymme) as Skotyp[];
const heltal = Array.from({ length: 16 }, (_, i) => inreMatt(34 + i));

/** Fotpasset. Mät med linjal, en fot i taget, eller räkna baklänges från en sko som redan sitter. */
export const Fotpass = medSkor(Passet);

function Passet(skorna: Skorna) {
  const t = useTranslations("fotpasset");
  const g = useTranslations("gemensamt");
  const sprak = useLocale();
  const klient = useArKlient();
  const oppet = useOppet();
  const pass = useFotpass();
  const { personer } = useKund();
  const [fas, sattFas] = useState<Fas | null>(null);
  const [id, sattId] = useState<string | undefined>();
  const [text, sattText] = useState({ vanster: "", hoger: "" });
  const [bredd, sattBredd] = useState({ vanster: "", hoger: "" });
  const [breddfel, sattBreddfel] = useState(false);
  const breddfalt = useRef<HTMLInputElement>(null);
  const [fel, sattFel] = useState<string | null>(null);
  const [namn, sattNamn] = useState("");
  const [par, sattPar] = useState<Fotpar | null>(null);
  const [skosvar, sattSkosvar] = useState<Skosvar | null>(null);
  const falt = useRef<HTMLInputElement>(null);
  const steget = useRef<HTMLParagraphElement>(null);
  const [borta, sattBorta] = useState<Person | null>(null);
  const ruta = useRef<HTMLParagraphElement>(null);
  const nu: Fas = fas ?? (klient && pass ? "visa" : "vanster");

  const ga = (f: Fas) => { sattFel(null); sattBreddfel(false); sattFas(f); requestAnimationFrame(() => {
    falt.current?.focus({ preventScroll: true });
    /* Knappen Nästa sitter längst ner. Utan det här hamnar nästa steg ovanför skärmen. */
    const topp = steget.current?.getBoundingClientRect().top;
    if (topp !== undefined && (topp < 72 || topp > innerHeight * 0.6)) steget.current!.scrollIntoView({ block: "start" });
  }); };
  const borja = (person?: typeof pass) => {
    sattId(person?.id);
    sattNamn(person?.namn ?? "");
    sattText(person ? { vanster: String(person.par.vanster.langd), hoger: String(person.par.hoger.langd) } : { vanster: "", hoger: "" });
    sattBredd({ vanster: String(person?.par.vanster.bredd ?? ""), hoger: String(person?.par.hoger.bredd ?? "") });
    ga("vanster");
  };
  const matt = (sida: "vanster" | "hoger") => {
    const m = tolkaMatt(text[sida]);
    if (!m.ok) { sattFel(t(`fel.${m.fel}`)); falt.current?.focus(); return; }
    const b = tolkaBredd(bredd[sida]);
    if (!b.ok) { sattBreddfel(true); breddfalt.current?.focus(); return; }
    if (sida === "vanster") { sattText((x) => ({ ...x, vanster: String(m.mm) })); ga("hoger"); return; }
    const v = tolkaMatt(text.vanster);
    if (!v.ok) { ga("vanster"); return; }
    if (Math.abs(v.mm - m.mm) > 15) { sattFel(t("fel.olika", { mm: Math.abs(v.mm - m.mm) })); return; }
    const bv = tolkaBredd(bredd.vanster);
    sattPar({ vanster: { langd: v.mm, fel: matfel.linjal, ...(bv.ok && bv.mm ? { bredd: bv.mm } : {}) }, hoger: { langd: m.mm, fel: matfel.linjal, ...(b.mm ? { bredd: b.mm } : {}) }, metod: "linjal" });
    ga("namn");
  };
  const spara = () => {
    if (!par) return;
    sparaPerson({ id, namn: namn.trim() || t("du"), par });
    sattFas("visa");
  };

  const angra = borta && !personer.some((p) => p.id === borta.id) && (
    <p ref={ruta} role="status">{t("borta", { namn: borta.namn })} <button type="button" className="textknapp" onClick={() => { aterstallPerson(borta); sattBorta(null); sattFas("visa"); }}>{t("angraBorta")}</button></p>
  );

  const taBort = (p: Person) => {
    sattBorta(p);
    taBortPerson(p.id);
    /* Med det sista fotpasset borta blir sidan kort. Knappen som ångrar ska ändå synas. */
    requestAnimationFrame(() => { ruta.current?.scrollIntoView({ block: "center" }); ruta.current?.querySelector("button")?.focus({ preventScroll: true }); });
  };

  if (nu === "visa" && pass) return <Klart skorna={skorna} pass={pass} personer={personer} angra={angra} taBort={taBort} mat={() => borja(pass)} ny={() => borja()} sko={() => { sattId(pass.id); sattNamn(pass.namn); ga("sko"); }} />;

  if (nu === "sko") return <FranSko skorna={skorna} start={skosvar} tillbaka={() => ga("vanster")} klar={(p, s) => { sattPar(p); sattSkosvar(s); ga("namn"); }} />;

  if (nu === "namn" && par) {
    return (
      <form className={css.tva} onSubmit={(e) => { e.preventDefault(); spara(); }}>
        <Fotbild par={par} />
        <div className={css.hog}>
          <p ref={steget} className={css.steg}>{t("steg", { nu: 3 })}</p>
          <h2 className="mellan">{t("vems")}</h2>
          <div className="falt">
            <label htmlFor="fotnamn">{t("namn")}</label>
            <input id="fotnamn" ref={falt} className="inmatning" value={namn} maxLength={40} autoComplete="given-name" placeholder={t("du")} onChange={(e) => sattNamn(e.target.value)} />
          </div>
          <div className={css.rad}><button type="submit" className="knapp">{t("spara")}</button><button type="button" className="textknapp" onClick={() => ga(par.metod === "linjal" ? "hoger" : "sko")}>{g("tillbaka")}</button></div>
          <p className="liten tyst">{t(oppet?.konto ? "sparasHar" : "sparasBara")}</p>
          <Sparfel />
        </div>
      </form>
    );
  }

  const sida = nu === "hoger" ? "hoger" : "vanster";
  const tolkat = tolkaMatt(text[sida]);
  const langd = tolkat.ok ? tolkat.mm : 264;
  return (
    <>
    <Mottagna klar={() => sattFas("visa")} />
    {angra}
    <form className={css.tva} noValidate onSubmit={(e) => { e.preventDefault(); matt(sida); }}>
      <div className={css.mork} data-ljus="rontgen"><Matband langd={langd} sida={sida} text={t("bild", { mm: langd })} /></div>
      <div className={css.hog}>
        <p ref={steget} className={css.steg}>{t("steg", { nu: sida === "vanster" ? 1 : 2 })}</p>
        <h2 className="mellan">{t(`fraga.${sida}`)}</h2>
        <ol className={css.lista}>{(["papper", "streck", "linjal"] as const).map((s) => <li key={s}>{t(`gor.${s}`)}</li>)}</ol>
        {sida === "vanster" && <p>{t("ingenLinjal")} <a href={sprak === "sv" ? "/matt/mattblad-sv.pdf" : "/matt/mattblad-en.pdf"} download={`kardua-${sprak === "sv" ? "mattblad" : "foot-measure"}.pdf`}>{t("mattblad")}</a>. <span className="tyst">{t("mattbladText")}</span></p>}
        <div className="falt">
          <label htmlFor="fotmatt">{t(`falt.${sida}`)}</label>
          <input key={sida} id="fotmatt" ref={falt} className="inmatning" inputMode="decimal" autoComplete="off" enterKeyHint="next" value={text[sida]} aria-invalid={!!fel} aria-describedby={fel ? "fotfel" : "fothjalp"} onChange={(e) => { sattText((x) => ({ ...x, [sida]: e.target.value })); sattFel(null); }} />
          {fel ? <p id="fotfel" className="fel" role="alert">{fel}</p> : <p id="fothjalp" className="liten tyst">{t("hjalp")}</p>}
        </div>
        <div className="falt">
          <label htmlFor="fotbredd">{t("bredd")}</label>
          <input key={`b${sida}`} id="fotbredd" ref={breddfalt} className="inmatning" inputMode="decimal" autoComplete="off" value={bredd[sida]} aria-invalid={breddfel} aria-describedby="breddtext" onChange={(e) => { sattBredd((x) => ({ ...x, [sida]: e.target.value })); sattBreddfel(false); }} />
          <p id="breddtext" className={breddfel ? "fel" : "liten tyst"} role={breddfel ? "alert" : undefined}>{t(breddfel ? "fel.bredd" : "breddHjalp")}</p>
        </div>
        <div className={css.rad}>
          <button type="submit" className="knapp">{g("nasta")}</button>
          {sida === "hoger" ? <button type="button" className="textknapp" onClick={() => ga("vanster")}>{g("tillbaka")}</button>
            : <button type="button" className="textknapp" onClick={() => ga("sko")}>{t("harSko")}</button>}
          {klient && pass && <button type="button" className="textknapp" onClick={() => sattFas("visa")}>{g("avbryt")}</button>}
        </div>
      </div>
    </form>
    </>
  );
}

function Fotbild({ par }: { par: Fotpar }) {
  const t = useTranslations("fotpasset");
  const { fot, sida } = langstaFoten(par);
  return <div className={css.mork} data-ljus="rontgen"><Matband langd={fot.langd} sida={sida === "vanster" ? "vanster" : "hoger"} text={t("bild", { mm: fot.langd })} /></div>;
}

function Klart({ skorna, pass, personer, angra, taBort, mat, ny, sko }: { skorna: Skorna; pass: Person; personer: Person[]; angra: ReactNode; taBort: (p: Person) => void; mat: () => void; ny: () => void; sko: () => void }) {
  const t = useTranslations("fotpasset");
  const g = useTranslations("gemensamt");
  const typ = useTranslations("skotyp");
  const sprak = useLocale();
  const { fot, sida, skillnad, inlagg } = langstaFoten(pass.par);
  const bred = bredasteFoten(pass.par).bredd;
  const storlek = (s: Skotyp) => bastaStorlek(pass.par, heltal, s)?.storlek.eu;
  const fler = useFullt(personer.length, GRANS_UTAN_KONTO.personer);
  const kontoOppet = useOppet()?.konto;
  /* Kom hon hit från Hjälp mig välja väntar frågorna på henne. */
  const v = useTranslations("valj");
  const { fraga: fragor } = useForrad(valjstegen);
  return (
    <>
      <Mottagna />
      {personer.length > 1 && (
        <div className={css.val} role="radiogroup" aria-label={t("vems")} onKeyDown={piltangent}>
          {personer.map((p) => <button key={p.id} type="button" role="radio" aria-checked={p.id === pass.id} tabIndex={p.id === pass.id ? 0 : -1} onClick={() => valjPerson(p.id)}>{p.namn}</button>)}
        </div>
      )}
      <div className={css.tva}>
        <Fotbild par={pass.par} />
        <div className={css.hog} aria-live="polite">
          <h2 className="mellan">{t("klart", { namn: pass.namn })}</h2>
          <p className={css.siffra}>{fot.langd} <small>mm</small></p>
          <p>{t(`langst.${sida}`, { mm: skillnad })} {t(`sakert.${pass.par.metod}`, { mm: fot.fel })}</p>
          {bred && <p>{t("breddVisad", { mm: bred })}</p>}
          {inlagg && <p className="stark">{t(`inlagg.${inlagg}`)}</p>}
          <div className={css.rad}>
            {fragor
              ? <Link href={{ pathname: "/hjalp-mig-valja", query: Object.fromEntries(new URLSearchParams(fragor)) }} className="knapp">{v("tillbaka")}</Link>
              : <Link href="/skor" className="knapp">{t("seSkor")}</Link>}
            <button type="button" className="textknapp" onClick={mat}>{t("matOm")}</button>
          </div>
          <DelaMatt person={pass} />
        </div>
      </div>
      <Sitter {...skorna} par={pass.par} />
      <div className={css.tva} data-topp="">
        <div className={css.hog}>
          <h2 className="mellan">{t("storlekar")}</h2>
          <table className={css.tabell}>
            <thead><tr><th scope="col">{t("typ")}</th>{(["eu", "uk", "usHerr", "usDam"] as const).map((x) => <th key={x} scope="col">{t(x)}</th>)}</tr></thead>
            <tbody>{typer.map((s) => {
              const eu = storlek(s);
              const andra = eu ? iAndraLander(eu) : null;
              return <tr key={s}><td>{typ(s)}</td><td className="stark">{eu ?? t("ingen")}</td>{(["uk", "usHerr", "usDam"] as const).map((x) => <td key={x}>{andra && skrivTal(andra[x], sprak)}</td>)}</tr>;
            })}</tbody>
          </table>
          <p className="liten tyst">{t("cm", { cm: skrivTal(iCentimeter(fot.langd), sprak) })} {t("storlekarText")}</p>
        </div>
        <div className={css.hog}>
          <h2 className="mellan">{t("familj")}</h2>
          <ul className={css.lista}>
            {personer.map((p) => (
              <li key={p.id}>
                <span><span className="stark">{p.namn}</span><br /><span className="liten tyst">{t("vh", { v: p.par.vanster.langd, h: p.par.hoger.langd })}, {new Date(p.uppdaterad).toLocaleDateString(bcp(sprak), { day: "numeric", month: "long", year: "numeric" })}</span></span>
                <button type="button" className="textknapp" onClick={() => taBort(p)} aria-label={t("taBortPerson", { namn: p.namn })}>{g("taBort")}</button>
              </li>
            ))}
          </ul>
          {angra}
          {fler ? <p>{t("familjKonto")} <Link href="/konto">{t("tillKonto")}</Link></p> : <button type="button" className="knapp knapp-ram" onClick={ny}>{t("laggTill")}</button>}
          <button type="button" className="textknapp" onClick={sko}>{t("harSko")}</button>
          {kontoOppet === false && <p className="liten tyst">{t("sparasBara")}</p>}
        </div>
      </div>
    </>
  );
}

interface Skosvar { val: string | null; typ: Skotyp; eu: string; satt: Satt; inner: string }
function FranSko({ skorna, start, tillbaka, klar }: { skorna: Skorna; /** Det man svarade nyss, om man går tillbaka. */ start: Skosvar | null; tillbaka: () => void; klar: (p: Fotpar, s: Skosvar) => void }) {
  const t = useTranslations("fotpasset");
  const g = useTranslations("gemensamt");
  const typnamn = useTranslations("skotyp");
  const mattsatta = useMemo(() => skorna.skor.filter((s) => s.storlekar.some((x) => x.matt)), [skorna.skor]);
  const [val, sattVal] = useState<string | null>(start?.val ?? null);
  const [typ, sattTyp] = useState<Skotyp>(start?.typ ?? "sneaker");
  const [eu, sattEu] = useState(start?.eu ?? "");
  const [inner, sattInner] = useState(start?.inner ?? "");
  const [satt, sattSatt] = useState<Satt>(start?.satt ?? "sitter");
  const [fel, sattFel] = useState(false);
  const sko = mattsatta.find((s) => s.handle === val);
  const tal = Number(eu.replace(",", "."));
  const giltig = tal >= 30 && tal <= 52;
  const inre = sko?.storlekar.find((s) => s.eu === tal)?.matt?.inreLangd;
  const sula = tolkaMatt(inner);
  const innerFel = fel && !sko && inner.trim() !== "" && !sula.ok;
  const fot = !sko && inner.trim() ? (sula.ok ? fotFranInnersula(sula.mm, typ, satt) : null) : giltig ? fotFranSko(tal, sko?.typ ?? typ, satt, inre) : null;
  const storleksfel = fel && !fot && !innerFel;
  return (
    <form className={css.tva} noValidate onSubmit={(e) => { e.preventDefault(); if (!fot) { sattFel(true); return; } klar({ vanster: fot, hoger: fot, metod: "sko" }, { val, typ, eu, satt, inner }); }}>
      <div className={css.mork} data-ljus="rontgen"><Matband langd={fot?.langd ?? 264} sida="hoger" text={t("bild", { mm: fot?.langd ?? 264 })} /></div>
      <div className={css.hog}>
        <h2 className="mellan">{t("sko.rubrik")}</h2>
        {mattsatta.length > 0 && <Skofalt {...skorna} skor={mattsatta} id="skoval" etikett={t("sko.vilken")} tomt={t("sko.annan")} vald={val} valj={sattVal} />}
        {!sko && (
          <div className="falt">
            <label htmlFor="skotyp">{t("typ")}</label>
            <select id="skotyp" className="inmatning" value={typ} onChange={(e) => sattTyp(e.target.value as Skotyp)}>{typer.map((s) => <option key={s} value={s}>{typnamn(s)}</option>)}</select>
          </div>
        )}
        {!sko && (
          <div className="falt">
            <label htmlFor="skoinner">{t("sko.inner")}</label>
            <input id="skoinner" className="inmatning" inputMode="decimal" autoComplete="off" value={inner} aria-invalid={innerFel} aria-describedby="innertext" onChange={(e) => { sattInner(e.target.value); sattFel(false); }} />
            <p id="innertext" className={innerFel ? "fel" : "liten tyst"} role={innerFel ? "alert" : undefined}>{innerFel ? t("sko.innerFel") : !sko && inner.trim() && fot ? t("sko.harInner", { mm: fot.fel }) : t("sko.innerHjalp")}</p>
          </div>
        )}
        <div className="falt">
          <label htmlFor="skostl">{t(sko ? "sko.storlek" : "sko.eller")}</label>
          <input id="skostl" className="inmatning" inputMode="decimal" value={eu} aria-invalid={storleksfel} aria-describedby={storleksfel ? "skofel" : undefined} onChange={(e) => sattEu(e.target.value)} />
          {storleksfel && <p id="skofel" className="fel" role="alert">{t("sko.fel")}</p>}
        </div>
        <fieldset>
          <legend className="stark" style={{ marginBottom: 8 }}>{t("sko.satt")}</legend>
          <div className={css.val}>{(["tajt", "sitter", "rymlig"] as const).map((s) => <button key={s} type="button" aria-pressed={satt === s} onClick={() => sattSatt(s)}>{t(`sko.${s}`)}</button>)}</div>
        </fieldset>
        {(sko || !inner.trim()) && <p className="liten tyst">{t(inre ? "sko.harMatt" : "sko.saknarMatt")}</p>}
        <div className={css.rad}>
          <button type="submit" className="knapp">{g("nasta")}</button>
          <button type="button" className="textknapp" onClick={tillbaka}>{t("matIstallet")}</button>
        </div>
      </div>
    </form>
  );
}
