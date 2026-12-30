"use client";

import type { Sko } from "@kardua/shopify";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Tradning } from "@/komponenter/Snore";
import { skrivTal } from "@/lib/form";
import { useOppet } from "@/lib/oppet";
import { synligt } from "@/lib/synligt";
import css from "./Bevaka.module.css";

/** Storleken är slut. Kunden lämnar sin adress och får ett enda mejl när den finns igen. Syns bara när mejlen går att skicka. */
export function Bevaka({ sko, eu }: { sko: Pick<Sko, "handle">; /** null när kunden inte har valt storlek än. */ eu: number | null }) {
  const t = useTranslations("produkt.bevaka");
  const sprak = useLocale() as "sv" | "en";
  const oppet = useOppet();
  const [oppen, oppna] = useState(false);
  const [skickar, sattSkickar] = useState(false);
  const [fel, sattFel] = useState<"felEpost" | "fel" | null>(null);
  /* Storlekarna man redan har bett om, så att svaret står kvar när man tittar på en annan. */
  const [klara, sattKlara] = useState<Record<number, { epost: string; finns: boolean }>>({});
  const falt = useRef<HTMLInputElement>(null);
  useEffect(() => { if (oppen) falt.current?.focus(); }, [oppen]);
  if (!oppet?.bevaka) return null;
  if (eu === null) return <p className="liten tyst">{t("valj")}</p>;
  const storlek = skrivTal(eu, sprak), klar = klara[eu];
  if (klar) return <p role="status" className="stark">{t(klar.finns ? "finns" : "klart", { storlek, epost: klar.epost })}</p>;
  if (!oppen) return <button type="button" className={`knapp knapp-ram knapp-full ${css.knapp}`} onClick={() => oppna(true)}>{t("knapp", { storlek })}</button>;

  const skicka = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const epost = String(new FormData(e.currentTarget).get("epost") ?? "").trim();
    if (!/^\S+@\S+\.\S+$/.test(epost)) { sattFel("felEpost"); falt.current?.focus(); return; }
    sattFel(null);
    sattSkickar(true);
    try {
      const r = await fetch("/api/bevaka", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ epost, handle: sko.handle, eu, sprak }) });
      if (!r.ok) throw new Error();
      const { finns = false } = (await r.json()) as { finns?: boolean };
      sattKlara((k) => ({ ...k, [eu]: { epost, finns } }));
    } catch { sattFel("fel"); }
    sattSkickar(false);
  };
  return (
    <form className={css.form} onSubmit={(e) => void skicka(e)} noValidate>
      <label htmlFor="bevaka-epost" className="stark">{t("knapp", { storlek })}</label>
      <div className={css.rad}>
        <input ref={falt} id="bevaka-epost" name="epost" type="email" inputMode="email" autoComplete="email" maxLength={200} className="inmatning" placeholder={t("epost")} aria-invalid={fel === "felEpost"} aria-describedby="bevaka-h" />
        {!skickar && <button type="submit" className="knapp knapp-ram">{t("skicka")}</button>}
      </div>
      {skickar && <Tradning text={t("skickar")} />}
      {fel && <p ref={synligt} className="fel" role="alert">{t(fel)}</p>}
      <p id="bevaka-h" className="liten tyst">{t("liten")}</p>
    </form>
  );
}
