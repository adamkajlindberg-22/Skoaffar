"use client";

import { sok, tolkaFraga, type Sko } from "@kardua/shopify";
import { useTranslations } from "next-intl";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { Ruta } from "./Ruta";
import { Skokort } from "./Skokort";
import css from "./Sokruta.module.css";
import { Tradning } from "./Snore";

let hamtade: Promise<Sko[]> | null = null;
/** Sökningen räknas i webbläsaren, så träffarna kommer medan man skriver. Katalogen hämtas först när rutan öppnas. */
export const katalog = () =>
  (hamtade ??= fetch("/api/skor").then(async (r) => {
    if (!r.ok) throw new Error(String(r.status));
    return ((await r.json()) as { skor: Sko[] }).skor;
  }).catch((e) => { hamtade = null; throw e; }));

export function Sokruta() {
  const t = useTranslations("sokning");
  const [oppen, satt] = useState(false);
  const [text, sattText] = useState("");
  const [skor, sattSkor] = useState<Sko[] | null>(null);
  const [fel, sattFel] = useState(false);
  const router = useRouter();
  const vag = usePathname();
  const sen = useDeferredValue(text);

  useEffect(() => {
    const oppna = () => { satt(true); sattFel(false); katalog().then(sattSkor, () => sattFel(true)); };
    const tangent = (e: KeyboardEvent) => {
      const falt = (e.target as HTMLElement | null)?.closest("input, textarea, select, [contenteditable]");
      if ((e.key === "/" && !falt) || (e.key === "k" && (e.metaKey || e.ctrlKey))) { e.preventDefault(); oppna(); }
    };
    addEventListener("kardua:sok", oppna);
    addEventListener("keydown", tangent);
    return () => { removeEventListener("kardua:sok", oppna); removeEventListener("keydown", tangent); };
  }, []);
  const [forraVag, sattForra] = useState(vag);
  if (forraVag !== vag) { sattForra(vag); satt(false); }

  const traffar = useMemo(() => (skor && sen.trim().length > 1 ? sok(skor, tolkaFraga(sen)) : null), [skor, sen]);
  const forslag = [t("forslag1"), t("forslag2"), t("forslag3")];

  return (
    <Ruta oppen={oppen} stang={() => satt(false)} rubrik={t("rubrik")} form="hel">
      <form role="search" className={css.form} onSubmit={(e) => { e.preventDefault(); if (text.trim()) { satt(false); router.push({ pathname: "/skor", query: { q: text.trim() } }); } }}>
        <label htmlFor="sok" className="dold">{t("etikett")}</label>
        {/* Rutan öppnas för att skriva i, så markören ska stå här. */}
        <input id="sok" type="search" autoFocus autoComplete="off" enterKeyHint="search" maxLength={300} placeholder={t("platshallare")} value={text} onChange={(e) => sattText(e.target.value)} />
      </form>
      {!text.trim() && (
        <div className={css.forslag}>
          <p className="tyst">{t("tipsa")}</p>
          <ul>{forslag.map((f) => <li key={f}><button type="button" onClick={() => sattText(f)}>{f}</button></li>)}</ul>
        </div>
      )}
      {fel && <p className="fel" role="alert">{t("fel")}</p>}
      {text.trim().length > 1 && !skor && !fel && <Tradning text={t("letar")} />}
      {traffar && (
        <div className={css.traffar}>
          <p role="status" className="tyst">{t("antal", { antal: traffar.length })}</p>
          {traffar.length > 0
            ? <div className={css.rutnat}>{traffar.slice(0, 8).map(({ sko }) => <Skokort key={sko.handle} sko={sko} />)}</div>
            : <p className="ingress">{t("inga")} <Link href={{ pathname: "/fraga", query: { q: text.trim() } }}>{t("fragaOss")}</Link></p>}
        </div>
      )}
    </Ruta>
  );
}
