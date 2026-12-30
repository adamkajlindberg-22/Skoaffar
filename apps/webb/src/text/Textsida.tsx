import type { Metadata } from "next";
import type { ComponentType } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { EnkelVag } from "@/i18n/routing";
import { innehall, type Sidnamn } from "@/innehall";
import { Miljo } from "@/komponenter/Miljo";
import { sidmeta } from "@/lib/meta";
import type { Miljonamn } from "@/lib/miljoer";
import { Bolag } from "./Bolag";
import { Avsnitt } from "./Stycke";
import css from "./Text.module.css";

type Params = { params: Promise<{ locale: string }> };

/** Bygger en textsida: lugn topp eller ett foto, avsnitten, och vem man handlar av. */
export function textsida(namn: Sidnamn, vag: EnkelVag, { bild, bolag = false, block = false, sist: Sist }: { bild?: Miljonamn; bolag?: boolean; /** Det som visas under texten. */ sist?: ComponentType; /** Texten på det blå blocket i fotot. */ block?: boolean } = {}) {
  async function Sida({ params }: Params) {
    const locale = (await params).locale as "sv" | "en";
    setRequestLocale(locale);
    const t = await getTranslations("textsidor");
    const s = innehall(locale).sidor[namn];
    const inne = <><Avsnitt delar={s.delar} etikett={t("paSidan")} />{Sist && <Sist />}{bolag && <Bolag />}</>;
    if (bild) return (
      <>
        <Miljo bild={bild} hel block={block}><h1 className="hero-rubrik">{s.rubrik}</h1><p className="ingress">{s.ingress}</p></Miljo>
        <div className={`innehall ${css.under}`}>{inne}</div>
      </>
    );
    return (
      <div className={`innehall ${css.sida}`}>
        <header className={css.topp}><h1 className="rubrik">{s.rubrik}</h1><p className="ingress">{s.ingress}</p></header>
        {inne}
      </div>
    );
  }
  async function meta({ params }: Params): Promise<Metadata> {
    const { locale } = await params, s = innehall(locale).sidor[namn];
    return sidmeta(locale, s.titel, s.beskrivning, vag, bild ? `/bilder/${bild}.webp` : undefined);
  }
  return { Sida, meta };
}
