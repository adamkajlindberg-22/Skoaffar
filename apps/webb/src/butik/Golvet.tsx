"use client";

import { inreMatt } from "@kardua/passform";
import type { Sko } from "@kardua/shopify";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { renderSVG } from "uqr";
import { getPathname, Link, useRouter } from "@/i18n/navigation";
import { Ruta } from "@/komponenter/Ruta";
import { Tradning } from "@/komponenter/Snore";
import { Storlekar } from "@/komponenter/Storlekar";
import { useAdress } from "@/lib/adress";
import type { Rum, Rumssko } from "@/lib/golvet";
import { skrivTal } from "@/lib/form";
import { golvsatt, type Golvsatt } from "@/lib/golvkoll";
import { katalog } from "@/lib/katalog";
import { horRop, ropa } from "@/lib/ropa";
import css from "./Golvet.module.css";

type Fas = "letar" | "hittat" | "star";

/** Knappen längre ner på sidan öppnar samma ruta som den vid storleken. */
export function Golvknapp({ className }: { className?: string }) {
  const t = useTranslations("golvet");
  return <button type="button" className={className} onClick={() => ropa("kardua:golvet")}>{t("knapp")}</button>;
}

/** Skon på kundens eget golv, genom telefonens kamera, i verklig storlek. 3D-koden hämtas först när rutan öppnas. */
export function Golvet({ sko, eu, valj }: { sko: Pick<Sko, "handle" | "kategori" | "namn" | "storlekar" | "last" | "modell">; /** Storleken som är vald eller föreslagen på sidan. */ eu: number; valj: (eu: number) => void }) {
  const t = useTranslations("golvet");
  const sprak = useLocale() as "sv" | "en";
  const fran = useAdress().get("golv");
  const [oppen, sattOppen] = useState(false);
  const [satt, sattSatt] = useState<Golvsatt | null>(null);
  const [status, sattStatus] = useState<"vantar" | "klar" | "fel" | "nekad">("vantar");
  const [langd, sattLangd] = useState<number | null>(null);
  const [fil, sattFil] = useState<string | null>(null);
  const [fas, sattFas] = useState<Fas | null>(null);
  const [kopierad, sattKopierad] = useState(false);
  const [omgang, sattOmgang] = useState(0);
  const [andra, sattAndra] = useState<Pick<Sko, "handle" | "namn" | "kategori">[]>([]);
  const router = useRouter();
  const tre = useRef<{ kod: typeof import("@/lib/golvet"); sko: Rumssko } | null>(null);
  const rum = useRef<Rum | null>(null);
  const ovanpa = useRef<HTMLDivElement>(null);
  const inre = (n: number) => (sko.storlekar.find((s) => s.eu === n)?.matt ?? inreMatt(n)).inreLangd;
  const skriv = (n: number) => skrivTal(n, sprak);
  /** Länken som datorn visar som en kod att fotografera. Storleken följer med. */
  const mobillank = () => new URL(getPathname({ locale: sprak, href: { pathname: "/skor/[kategori]/[sko]", params: { kategori: sko.kategori, sko: sko.handle }, query: { golv: eu } } }), location.href).href;
  const ordning = sko.storlekar.map((s) => s.eu);
  const granne = (steg: number) => ordning[ordning.indexOf(eu) + steg];

  useEffect(() => horRop("kardua:golvet", () => { sattOppen(true); void golvsatt().then(sattSatt); }), []);
  /* Kommer man hit från datorns ruta öppnas skon direkt, i storleken som var vald där. */
  useEffect(() => {
    if (fran === null) return;
    const n = Number(fran);
    if (ordning.includes(n)) valj(n);
    ropa("kardua:golvet");
  }, [fran]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Modellen hämtas en gång. På iPhone görs filen om när storleken ändras. */
  useEffect(() => {
    if (!oppen || !satt || !sko.modell) return;
    let borta = false;
    let adress: string | null = null;
    sattStatus("vantar");
    sattFil(null);
    void (async () => {
      try {
        const kod = tre.current?.kod ?? await import("@/lib/golvet");
        const modell = tre.current?.sko ?? await kod.laddaRumssko(sko.modell!);
        if (borta) return;
        tre.current = { kod, sko: modell };
        modell.storlek(inre(eu));
        sattLangd(modell.langd(inre(eu)));
        if (satt === "iphone") {
          const f = await kod.usdz(modell);
          if (borta) return;
          adress = URL.createObjectURL(f);
          sattFil(adress);
        }
        sattStatus("klar");
      } catch { if (!borta) sattStatus("fel"); }
    })();
    return () => { borta = true; if (adress) URL.revokeObjectURL(adress); };
  }, [oppen, satt, eu, sko.modell, omgang]); // eslint-disable-line react-hooks/exhaustive-deps

  /* De andra skorna som finns i 3D. Går de inte att hämta går det fortfarande att visa den här. */
  useEffect(() => { if (oppen) katalog().then((s) => sattAndra(s.filter((x) => x.modell)), () => {}); }, [oppen]);
  useEffect(() => () => rum.current?.stang(), []);
  /* Storleken går att ändra även när kameran är på. */
  useEffect(() => { rum.current?.storlek(inre(eu)); }, [eu]); // eslint-disable-line react-hooks/exhaustive-deps

  const oppnaKameran = async () => {
    if (!tre.current || !ovanpa.current) return;
    try {
      /* Måste ske direkt i trycket, annars säger telefonen nej. */
      rum.current = await tre.current.kod.oppnaRummet(tre.current.sko, ovanpa.current, {
        letar: () => sattFas("letar"), hittat: () => sattFas("hittat"), star: () => sattFas("star"),
        slut: () => { rum.current = null; sattFas(null); },
      });
      sattOppen(false);
    } catch { sattStatus("nekad"); }
  };
  const kopiera = async () => { try { await navigator.clipboard.writeText(mobillank()); sattKopierad(true); } catch { /* Rutan går fortfarande att fotografera. */ } };

  if (!sko.modell) return null;
  return (
    <>
      <Ruta oppen={oppen} stang={() => sattOppen(false)} rubrik={t("rubrik")} form="mitt">
        <div className={css.ruta}>
          {andra.length > 1 && (
            <div className="falt">
              <label htmlFor="golvsko">{t("byt")}</label>
              <select id="golvsko" className="inmatning" value={sko.handle} onChange={(e) => { const ny = andra.find((s) => s.handle === e.target.value); if (ny) router.replace({ pathname: "/skor/[kategori]/[sko]", params: { kategori: ny.kategori, sko: ny.handle }, query: { golv: "" } }); }}>{andra.map((s) => <option key={s.handle} value={s.handle}>{s.namn}</option>)}</select>
            </div>
          )}
          <div>
            <h3 id="golvstorlek" className="etikett">{t("storlek")}</h3>
            <Storlekar sko={sko} eu={eu} valj={valj} etikett="golvstorlek" />
          </div>
          <div className={css.matt} aria-live="polite">
            {langd !== null && <p className="stark">{t("matt", { namn: sko.namn, eu: skriv(eu), cm: skriv(langd / 10) })}</p>}
            {langd !== null && <p className="liten tyst">{t("mattText")}</p>}
          </div>
          {satt === "dator" && (
            <div className={css.dator}>
              <div role="img" aria-label={t("qr", { namn: sko.namn })} dangerouslySetInnerHTML={{ __html: renderSVG(mobillank(), { border: 0, blackColor: "currentColor", whiteColor: "transparent" }) }} />
              <div><p>{t("dator")}</p><button type="button" className="textknapp" onClick={() => void kopiera()}>{t(kopierad ? "kopierad" : "kopiera")}</button></div>
            </div>
          )}
          {(satt === "iphone" || satt === "android") && (
            <>
              <p>{t(satt)} <span className="tyst">{t("privat")}</span></p>
              {status === "vantar" && <Tradning text={t("forbereder")} />}
              {satt === "iphone" && status === "klar" && fil && (
                /* iPhone öppnar kameran direkt bara när länken börjar med en bild. */
                <a className="knapp knapp-full" rel="ar" href={`${fil}#allowsContentScaling=0`} download={`${sko.handle}.usdz`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="dold" src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" alt="" /><span>{t("oppna")}</span>
                </a>
              )}
              {satt === "android" && (status === "klar" || status === "nekad") && <button type="button" className="knapp knapp-full" onClick={() => void oppnaKameran()}>{t("oppna")}</button>}
              {status === "nekad" && <p className="fel" role="alert">{t("nekad")}</p>}
            </>
          )}
          {satt === "inget" && <><p>{t("inget")}</p><Link href={{ pathname: "/studion", query: { sko: sko.handle } }} className="knapp knapp-full">{t("foto")}</Link></>}
          {status === "fel" && satt !== "dator" && satt !== "inget" && <p className="fel" role="alert">{t("fel")} <button type="button" className="textknapp" onClick={() => sattOmgang((n) => n + 1)}>{t("igen")}</button></p>}
        </div>
      </Ruta>
      {/* Knapparna som ligger över kamerabilden på Android. Syns bara när kameran är på. */}
      <div ref={ovanpa} className={css.ovanpa} data-pa={fas ? "" : undefined} aria-hidden={!fas}>
        {fas && <>
          <p role="status">{t(fas)}</p>
          <div>
            <button type="button" aria-label={t("mindre")} disabled={granne(-1) === undefined} onClick={() => valj(granne(-1)!)}>−</button>
            <span>{t("nuStorlek", { eu: skriv(eu) })}</span>
            <button type="button" aria-label={t("storre")} disabled={granne(1) === undefined} onClick={() => valj(granne(1)!)}>+</button>
            <button type="button" disabled={fas !== "star"} onClick={() => rum.current?.lyft()}>{t("flytta")}</button>
            <button type="button" onClick={() => rum.current?.stang()}>{t("stang")}</button>
          </div>
        </>}
      </div>
    </>
  );
}
