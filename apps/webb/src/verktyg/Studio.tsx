"use client";

import { useTranslations } from "next-intl";
import Image from "next/image";
import { iLager } from "@kardua/shopify";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { Tradning } from "@/komponenter/Snore";
import { useAdress } from "@/lib/adress";
import { delaFil } from "@/lib/dela";
import { klass } from "@/lib/form";
import { useFotoval } from "@/lib/fotoval";
import type { Skorna } from "@/lib/katalog";
import { useOppet } from "@/lib/oppet";
import { piltangent } from "@/lib/rorelse";
import { sparaFil } from "@/lib/sparafil";
import { synligt } from "@/lib/synligt";
import { Foreefter } from "./Foreefter";
import { medSkor } from "./medSkor";
import { Skoval } from "./Skoval";
import { Stall } from "./Stall";
import css from "./Studio.module.css";
import v from "./Verktyg.module.css";

type Lage = "stall" | "prova" | "look" | "miljo" | "fritt";
type Plats = "kullersten" | "sno" | "kontor" | "dansgolv";
type Fel = "prova" | "manad" | "delat" | "tak" | "barn" | "naken" | "ingen_person" | "oklart" | "onskan" | "bild" | "stangd" | "nat" | "samtycke" | "foto" | "text";
interface Lagesinfo { oppen: boolean; miljoer: boolean; kvar: number; konto?: boolean }
interface Bild { handle: string; url: string }

export const platsbilder: Record<Plats, string> = { kullersten: "/bilder/underlag-kullersten.webp", sno: "/bilder/underlag-sno.webp", kontor: "/bilder/kontor.webp", dansgolv: "/bilder/dans.webp" };
const platser = Object.keys(platsbilder) as Plats[];
const lagen: Lage[] = ["stall", "prova", "look", "miljo", "fritt"];
const kandaFel = new Set<string>(["prova", "manad", "delat", "tak", "barn", "naken", "ingen_person", "oklart", "onskan", "bild", "stangd"]);

/** Studion. Skon i 3D i kundens eget foto, och när AI:n är igång även på kundens ben. children är fotot av papperet man ställer sig framför. Till AI:n skickas fotot först när man trycker på knappen. */
export const Studio = medSkor(Studion, { ur: ["sko"], minst: 1, barnenMed: true });

function Studion({ children, ...skorna }: Skorna & { children: ReactNode }) {
  const { skor } = skorna;
  const t = useTranslations("studion");
  const fraga = useAdress();
  const start = fraga.get("sko");
  const [info, sattInfo] = useState<Lagesinfo | null>(null);
  const [onskat, sattLage] = useState<Lage>("stall");
  /* Utan 3D-modell går skon inte att ställa i fotot. Då är Studion bara provrummet, och det säger det som gäller där: fotot skickas när man trycker. */
  const iTre = skor.filter((s) => s.modell);
  const lage = onskat === "stall" && !iTre.length ? "prova" : onskat;
  const [plats, sattPlats] = useState<Plats>("kullersten");
  const [vald, valj] = useState<string>(skor.find((s) => s.handle === start)?.handle ?? skor[0]?.handle ?? "");
  const [foto, sattFoto] = useState<string | null>(null);
  const [samtycke, sattSamtycke] = useState(false);
  const [onskan, sattOnskan] = useState("");
  const [arbetar, sattArbetar] = useState(0);
  const [fel, sattFel] = useState<Fel | null>(null);
  const [bilder, sattBilder] = useState<Bild[]>([]);
  const resultat = useRef<HTMLDivElement>(null);
  const pagar = useRef(false);
  const fotoval = useFotoval();
  const namn = (h: string) => skor.find((s) => s.handle === h)?.namn ?? "";

  useEffect(() => {
    fetch("/api/studion").then((r) => (r.ok ? r.json() : null)).then((i: Lagesinfo | null) => sattInfo(i ?? { oppen: false, miljoer: false, kvar: 0 }), () => sattInfo({ oppen: false, miljoer: false, kvar: 0 }));
  }, []);

  const oppna = async (fil: File | undefined) => {
    if (!fil) return;
    try { const klart = await fotoval.gorKlart(fil, 1600); if (klart) { sattFoto(klart); sattBilder([]); sattFel(null); if (foto) sattSamtycke(false); } } catch { sattFel("bild"); }
  };

  /* Hela looken: den valda skon och två till, så olika som möjligt. */
  const trio = [vald, ...skor.filter((s) => s.handle !== vald && iLager(s)).sort((a, b) => Number(a.kategori === skor.find((x) => x.handle === vald)?.kategori) - Number(b.kategori === skor.find((x) => x.handle === vald)?.kategori)).filter((s, i, l) => l.findIndex((x) => x.kategori === s.kategori) === i || i === 1).map((s) => s.handle)].slice(0, 3);
  const antal = lage === "look" ? trio.length : 1;

  const gor = async () => {
    /* Två snabba tryck får inte bli två bilder. */
    if (pagar.current) return;
    pagar.current = true;
    try { await prova(); } finally { pagar.current = false; }
  };
  const prova = async () => {
    const fotot = await fotoval.invanta(foto);
    if (fotot === undefined) return;
    if (!fotot) return sattFel("foto");
    /* Ett nytt foto kan visa någon annan. Då behövs ett nytt ja. */
    if (!samtycke || (foto && fotot !== foto)) return sattFel("samtycke");
    if (lage === "fritt" && !onskan.trim()) return sattFel("text");
    if (!info?.oppen) return sattFel("stangd");
    sattFel(null);
    sattBilder([]);
    const blob = await (await fetch(fotot)).blob();
    const handtag = lage === "look" ? trio : [vald];
    let klara = 0;
    sattArbetar(handtag.length);
    await Promise.all(handtag.map(async (handle) => {
      const form = new FormData();
      form.set("foto", blob, "foto.jpg");
      form.set("sko", handle);
      form.set("lage", lage === "look" ? "prova" : lage);
      form.set("plats", plats);
      form.set("onskan", onskan);
      try {
        const svar = await fetch("/api/studion", { method: "POST", body: form, signal: AbortSignal.timeout(110_000) });
        const kropp = (await svar.json()) as { bild?: string; kvar?: number; fel?: string };
        if (kropp.bild) {
          klara++;
          sattBilder((b) => [...b, { handle, url: kropp.bild! }].sort((a, z) => handtag.indexOf(a.handle) - handtag.indexOf(z.handle)));
          if (kropp.kvar !== undefined) sattInfo((i) => i && { ...i, kvar: Math.min(i.kvar, kropp.kvar!) });
        } else {
          sattFel(kropp.fel && kandaFel.has(kropp.fel) ? (kropp.fel as Fel) : "nat");
          /* En annan flik eller enhet kan ha tagit de sista. */
          if (kropp.fel === "prova" || kropp.fel === "manad") sattInfo((i) => i && { ...i, kvar: 0 });
        }
      } catch { sattFel("nat"); }
      sattArbetar((n) => n - 1);
    }));
    if (klara) resultat.current?.scrollIntoView({ block: "nearest" });
  };

  const stangt = info?.oppen === false;
  const lagesval = !stangt && (info || !iTre.length) && (
    <div className="falt">
      <span className="etikett" id="slage">{t("lage")}</span>
      <div className={v.val} role="radiogroup" aria-labelledby="slage" onKeyDown={piltangent}>
        {lagen.filter((l) => l !== "stall" || iTre.length).map((l) => <button key={l} type="button" role="radio" aria-checked={l === lage} tabIndex={l === lage ? 0 : -1} onClick={() => { sattLage(l); sattFel(null); }}>{t(`lagen.${l}`)}</button>)}
      </div>
      <p className="tyst">{t(`om.${lage}`)}</p>
    </div>
  );
  if (lage === "stall" && iTre.length > 0) {
    const har = iTre.some((s) => s.handle === vald) ? vald : iTre[0]!.handle;
    return (
      <>
        {lagesval}
        <Stall skor={iTre} vald={har} valjare={<div className="falt"><span className="etikett">{t("sko")}</span><Skoval {...skorna} skor={iTre} vald={har} valj={valj} etikett={t("sko")} /></div>} />
        {stangt && <p className="tyst">{t("stall.aiSenare")}</p>}
      </>
    );
  }
  if (stangt) {
    return (
      <div className={v.hog}>
        <h2 className="mellan">{t("stangtRubrik")}</h2>
        <p className="ingress">{t("stangtText")}</p>
        <div className={v.rad}><Link href="/skor" className="knapp">{t("stangtSkor")}</Link><Link href="/skorontgen" className="textknapp">{t("stangtRontgen")}</Link></div>
      </div>
    );
  }
  const felrad = fel && <p ref={synligt} className="fel" role="alert">{t(`fel.${fel}`)} {(fel === "prova") && <Link href="/konto">{t("skapaKonto")}</Link>}</p>;
  const miljoStangd = info?.oppen && !info.miljoer && (lage === "miljo" || lage === "fritt");
  return (
    <div className={css.studio}>
      <div className={css.scen} ref={resultat}>
        {bilder.length > 0 && foto ? (
          <div className={klass(css.resultat, bilder.length > 1 && css.flera)}>
            {bilder.map((b) => (
              <figure key={b.handle}>
                <Foreefter fore={foto} efter={b.url} alt={t("resultatAlt", { sko: namn(b.handle) })} />
                <figcaption>
                  <b>{namn(b.handle)}</b>
                  <span>{t("markning")}</span>
                  <Spara url={b.url} namn={namn(b.handle)} />
                </figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <label className={css.ladda} data-foto={foto ? "" : undefined} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void oppna(e.dataTransfer.files[0]); }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- fotot finns bara i den här webbläsaren */}
            {foto ? <img src={foto} alt={t("dittFoto")} /> : <span className={css.papper}>{children}</span>}
            <input type="file" accept="image/*" className="dold" onChange={(e) => { void oppna(e.target.files?.[0]); e.target.value = ""; }} />
            <span className={klass("knapp", foto ? "knapp-kalk" : undefined)}>{t(foto ? "bytFoto" : "valjFoto")}</span>
            {!foto && <span className={css.rad}>{t("fotorad")}</span>}
          </label>
        )}
        {bilder.length > 0 && arbetar === 0 && (
          <label className="knapp knapp-ram">{t("bytFoto")}
            <input type="file" accept="image/*" className="dold" onChange={(e) => { void oppna(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
        )}
        {/* Blev några av bilderna klara står felet vid dem. */}
        {bilder.length > 0 && felrad}
        {arbetar > 0 && <div className={css.arbetar}><Tradning text={t("arbetar", { antal: arbetar })} /></div>}
      </div>

      <form className={css.val} noValidate onSubmit={(e) => { e.preventDefault(); void gor(); }}>
        {lagesval}
        <div className="falt">
          <span className="etikett">{t("sko")}</span>
          <Skoval {...skorna} vald={vald} valj={valj} etikett={t("sko")} />
          {lage === "look" && <p className="tyst">{t("trio", { a: namn(trio[0]!), b: namn(trio[1]!), c: namn(trio[2]!) })}</p>}
        </div>
        {lage === "miljo" && (
          <div className="falt">
            <span className="etikett" id="splats">{t("plats")}</span>
            <div className={css.platser} role="radiogroup" aria-labelledby="splats" onKeyDown={piltangent}>
              {platser.map((p) => (
                <button key={p} type="button" role="radio" aria-checked={p === plats} tabIndex={p === plats ? 0 : -1} onClick={() => sattPlats(p)}>
                  <span><Image src={platsbilder[p]} alt="" fill sizes="200px" quality={75} /></span>{t(`platser.${p}`)}
                </button>
              ))}
            </div>
          </div>
        )}
        {lage === "fritt" && (
          <div className="falt">
            <label htmlFor="sonskan">{t("onskan")}</label>
            <textarea id="sonskan" className="inmatning" rows={3} maxLength={300} placeholder={t("onskanExempel")} value={onskan} onChange={(e) => sattOnskan(e.target.value)} />
          </div>
        )}
        <label className={css.samtycke}>
          <input type="checkbox" checked={samtycke} onChange={(e) => { sattSamtycke(e.target.checked); sattFel(null); }} />
          <span>{t("samtycke")}</span>
        </label>
        <div className={css.gor}>
          <button type="submit" className="knapp" disabled={arbetar > 0 || !info || miljoStangd}>{t(lage === "look" ? "gorTre" : "gor")}</button>
          {info?.oppen && fel !== "delat" && fel !== "tak" && <span className="tyst">{t("kvar", { antal: info.kvar })}{antal > 1 && ` ${t("drar", { antal })}`}</span>}
        </div>
        {!bilder.length && felrad}
        {miljoStangd && <p className="tyst">{t("miljoStangd")}</p>}
        <p className="liten tyst">{t("integritet")} <Link href="/integritet">{t("merIntegritet")}</Link></p>
      </form>
    </div>
  );
}

function Spara({ url, namn }: { url: string; namn: string }) {
  const t = useTranslations("studion");
  const fil = `kardua-${namn.toLowerCase().normalize("NFD").replace(/[^a-z]/g, "")}.jpg`;
  const dela = async () => {
    const f = new File([await (await fetch(url)).blob()], fil, { type: "image/jpeg" });
    if (!(await delaFil(f, t("delaText", { sko: namn })))) await sparaFil(f, fil);
  };
  const kanDela = typeof navigator !== "undefined" && "canShare" in navigator;
  return (
    <span className={css.spara}>
      <a className="textknapp" href={url} download={fil}>{t("spara")}</a>
      {kanDela && <button type="button" className="textknapp" onClick={() => void dela()}>{t("dela")}</button>}
    </span>
  );
}

/** Platserna i galleriet kräver AI. Är den stängd säger texten det. */
export function Platstext() {
  const t = useTranslations("studion");
  return <p className="ingress">{t(useOppet()?.studio ? "galleriText" : "galleriStangt")}</p>;
}
