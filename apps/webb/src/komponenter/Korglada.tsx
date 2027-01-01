"use client";

import type { Korgrad, Sko } from "@kardua/shopify";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import { leveransdag, skrivTal, visaDag, visaPris } from "@/lib/form";
import { katalog, useSkor } from "@/lib/katalog";
import { andraAntal, hamtaKorg, korgforrad, laggIKorgen, tillKassan, useKorg } from "@/lib/korg";
import type { Urval } from "@/lib/kort";
import { useFotpass, useGillade } from "@/lib/kund";
import { doma } from "@/lib/passa";
import { synligt } from "@/lib/synligt";
import css from "./Korglada.module.css";
import { Ruta } from "./Ruta";
import { Vitfoto } from "./Skobild";
import { Skokort } from "./Skokort";
import { Tradning } from "./Snore";

const stang = () => korgforrad.skriv((k) => ({ ...k, oppen: false }));

export function Korglada() {
  const t = useTranslations("korg");
  const { oppen } = useKorg();
  return <Ruta oppen={oppen} stang={stang} rubrik={t("rubrik")}><Korginnehall vidLank={stang} /></Ruta>;
}

/** Katalogen, men bara när den behövs. null tills den har kommit. */
function useKatalog(behovs: boolean) {
  const [skor, satt] = useState<Sko[] | null>(null);
  useEffect(() => {
    if (!behovs) return;
    let borta = false;
    katalog().then((s) => { if (!borta) satt(s); }, () => { /* Utan katalog visas raden utan dom. */ });
    return () => { borta = true; };
  }, [behovs]);
  return skor;
}

/** Hur storleken i korgen sitter på kunden. Sägs bara när både foten och skon är uppmätta. */
function Passar({ rad, skor }: { rad: Korgrad; skor: Sko[] | null }) {
  const t = useTranslations("passning");
  const sprak = useLocale();
  const pass = useFotpass();
  const sko = skor?.find((s) => s.handle === rad.handle);
  const storlek = sko?.storlekar.find((s) => s.eu === rad.eu);
  if (!pass || !sko || !storlek?.matt) return null;
  const { passning, luft, sida } = doma(sko, storlek, pass.par);
  return (
    <p className={css.passar} data-sitter={passning === "sitter" || undefined}>
      {t(passning, { storlek: skrivTal(rad.eu!, sprak) })}. {luft < 0 ? t("ingenLuft", { mm: -luft }) : t(sida === "hoger" ? "luftHoger" : sida === "vanster" ? "luftVanster" : "luftLika", { mm: luft })}
    </p>
  );
}

/** Under en tom korg: det kunden har gillat, annars våra egna val. */
export function Korgforslag({ skor: valda, fler }: Urval) {
  const t = useTranslations("korg");
  const { korg, hamtad } = useKorg();
  const gillade = useGillade();
  /* Resten av skorna behövs bara för den som har gillat något. */
  const { skor } = useSkor({ skor: valda, fler: fler && gillade.length > 0 });
  if (!hamtad || korg?.rader.length) return null;
  if (!skor.length) return null;
  const mina = skor.filter((s) => gillade.includes(s.handle));
  return (
    <section className={css.forslag} aria-labelledby="korgforslag">
      <h2 className="mellan" id="korgforslag">{t(mina.length ? "gillat" : "valt")}</h2>
      <div className={css.rutnat}>{(mina.length ? mina : skor).slice(0, 4).map((s) => <Skokort key={s.handle} sko={s} />)}</div>
    </section>
  );
}

const rubrikFor = (r: Korgrad, sprak: string) => (r.eu ? `${r.namn}, ${skrivTal(r.eu, sprak)}` : r.namn);

/** Samma sko i två storlekar? Då är kunden osäker, och vi hjälper hellre än att skicka två par. */
const dubbel = (rader: Korgrad[]) => rader.find((r) => r.eu && rader.some((x) => x !== r && x.handle === r.handle && x.eu !== r.eu));

export function Korginnehall({ vidLank }: { vidLank?: () => void }) {
  const t = useTranslations("korg");
  const g = useTranslations("gemensamt");
  const sprak = useLocale() as "sv" | "en";
  const { korg, jobbar, vantar, fel, hamtad } = useKorg();
  const rader = korg?.rader ?? [];
  const pass = useFotpass();
  const gillade = useGillade();
  const [borta, sattBorta] = useState<Korgrad | null>(null);
  const skor = useKatalog(rader.length > 0 || (!!vidLank && gillade.length > 0));
  const angra = borta && !rader.some((r) => r.variantId === borta.variantId) && (
    <p className={css.borta} role="status">{t("borta", { namn: rubrikFor(borta, sprak) })} <button type="button" className="textknapp" disabled={jobbar} onClick={() => { void laggIKorgen(borta.variantId, borta.antal); sattBorta(null); }}>{t("angra")}</button></p>
  );
  if (!rader.length && vantar === "lagger") return <Tradning text={t("lagger")} />;
  if (!hamtad && !korg) return <Tradning text={t("hamtar")} />;
  if (!rader.length) {
    return (
      <div className={css.tom}>
        {fel && <p ref={synligt} className="fel" role="alert">{t(`fel.${fel}`)}</p>}
        {angra}
        {/* Gick korgen inte att hämta vet vi inte om den är tom. */}
        {fel === "hamta" ? <button type="button" className="knapp" disabled={jobbar} onClick={() => void hamtaKorg()}>{g("forsokIgen")}</button> : <p className="ingress">{t("tom")}</p>}
        <Link href="/skor" className={fel === "hamta" ? "textknapp" : "knapp"} onClick={vidLank}>{t("seSkor")}</Link>
        {vidLank && gillade.length > 0 && skor && (
          <div className={css.gillat} onClick={vidLank}>
            <h3 className="stark">{t("gillat")}</h3>
            <div className={css.par}>{skor.filter((s) => gillade.includes(s.handle)).slice(0, 4).map((s) => <Skokort key={s.handle} sko={s} sizes="220px" />)}</div>
          </div>
        )}
      </div>
    );
  }
  const osaker = dubbel(rader);
  const leverantorer = new Set(rader.map((r) => r.leverantor)).size;
  return (
    <div className={css.korg} data-sida={vidLank ? undefined : ""} aria-busy={jobbar}>
      {angra}
      {vantar === "lagger" && <p className="liten" role="status">{t("lagger")}</p>}
      <ul className={css.rader}>
        {rader.map((r) => {
          const vara = skor?.find((s) => s.handle === r.handle);
          const valbara = vara?.storlekar.filter((s) => s.eu === r.eu || (s.iLager && !rader.some((x) => x.variantId === s.variantId))) ?? [];
          return (
          <li key={r.id}>
            <div className={css.bild}>{r.bild && <Vitfoto src={r.bild} vitt={r.vitt} alt="" sizes="110px" />}</div>
            <div className={css.om}>
              <p className="stark">{r.kategori ? <Link href={{ pathname: "/skor/[kategori]/[sko]", params: { kategori: r.kategori, sko: r.handle }, ...(r.eu && { query: { storlek: r.eu } }) }} onClick={vidLank}>{rubrikFor(r, sprak)}</Link> : rubrikFor(r, sprak)}</p>
              <p className="liten tyst">{r.detalj[sprak]}</p>
              <Passar rad={r} skor={skor} />
              {r.slut && <p className="fel">{t("slut")}</p>}
              {!r.slut && r.leveransdagar && <p className="liten">{t("hosDig", { dag: visaDag(leveransdag(r.leveransdagar[1]), sprak) })}</p>}
              <div className={css.antal}>
                <button type="button" onClick={() => { if (r.antal === 1) sattBorta(r); void andraAntal(r.id, r.antal - 1); }} disabled={jobbar} aria-label={r.antal > 1 ? t("farre", { namn: r.namn }) : t("taBort", { namn: r.namn })}>−</button>
                <span aria-live="polite">{r.antal}</span>
                <button type="button" onClick={() => andraAntal(r.id, r.antal + 1)} disabled={jobbar || r.slut || r.antal >= 10} aria-label={t("fler", { namn: r.namn })}>+</button>
                {valbara.length > 1 && r.eu !== null && (
                  <select aria-label={t("storlek", { namn: r.namn })} value={r.eu} disabled={jobbar} onChange={(e) => { const ny = valbara.find((s) => s.eu === Number(e.target.value)); if (ny) void andraAntal(r.id, r.antal, ny.variantId); }}>{valbara.map((s) => <option key={s.eu} value={s.eu}>{skrivTal(s.eu, sprak)}</option>)}</select>
                )}
                {r.antal > 1 && <button type="button" className={css.taBort} disabled={jobbar} aria-label={t("taBort", { namn: r.namn })} onClick={() => { sattBorta(r); void andraAntal(r.id, 0); }}>{g("taBort")}</button>}
              </div>
            </div>
            <p className={css.pris}>{visaPris(r.summa ?? { ...r.pris, belopp: r.pris.belopp * r.antal }, sprak)}</p>
          </li>
          );
        })}
      </ul>
      {osaker && (
        <p className={css.hjalp}>{t("tvaStorlekar")} <Link href="/fotpasset" onClick={vidLank}>{t("valjStorlek")}</Link></p>
      )}
      {leverantorer > 1 && <p className="liten tyst">{t("fleraPaket", { antal: leverantorer })}</p>}
      {fel && <p ref={synligt} className="fel" role="alert">{t(`fel.${fel}`)}</p>}
      <div className={css.summa}>
        <p><span>{t("summa")}</span><b>{visaPris(korg!.summa, sprak)}</b></p>
        <p className="liten tyst">{t("moms")}</p>
        {korg!.kassa
          ? <button type="button" className="knapp knapp-full" disabled={jobbar || rader.some((r) => r.slut)} onClick={() => void tillKassan(rader)}>{t(vantar === "oppnar" ? "oppnar" : "tillKassan")}</button>
          : <><button type="button" className="knapp knapp-full" disabled>{t("tillKassan")}</button><p className="liten">{t("exempel")}</p></>}
        <p className="liten tyst">{t("oppetKop")}</p>
        <p className={`liten ${css.lankar}`}><Link href="/angra" onClick={vidLank}>{t("angerratt")}</Link><Link href="/kopvillkor" onClick={vidLank}>{t("villkor")}</Link></p>
      </div>
    </div>
  );
}
