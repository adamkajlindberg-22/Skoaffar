import type { Sko } from "@kardua/shopify";
import { useTranslations } from "next-intl";
import Image from "next/image";
import type { ComponentProps } from "react";
import { Link } from "@/i18n/navigation";
import css from "./Verktygen.module.css";

/** Tre av verktygen, och vägen till resten. */
export function Verktygen({ sko }: { /** Skon som ställs på golvet. */ sko: Pick<Sko, "kategori" | "handle"> | undefined }) {
  const t = useTranslations();
  const tre: { namn: "golvet" | "snorningen" | "packa"; href: ComponentProps<typeof Link>["href"]; src: string; fokus: string }[] = [
    ...(sko ? [{ namn: "golvet" as const, href: { pathname: "/skor/[kategori]/[sko]" as const, params: { kategori: sko.kategori, sko: sko.handle }, query: { golv: "" } }, src: "/bilder/torg-par.webp", fokus: "72% 78%" }] : []),
    { namn: "snorningen", href: "/snorningen", src: "/bilder/snorning.webp", fokus: "50% 36%" },
    { namn: "packa", href: "/packa", src: "/bilder/packa.webp", fokus: "92% 60%" },
  ];
  return (
    <section className={css.scen}>
      <div className={`innehall ${css.topp}`}>
        <h2 className="rubrik">{t("start.verktyg.rubrik")}</h2>
        <Link href="/verktyg" className="knapp knapp-ram">{t("start.verktyg.alla")}</Link>
      </div>
      <ul className={css.tre}>
        {tre.map(({ namn, href, src, fokus }) => (
          <li key={namn}>
            <Link href={href}>
              <span className={css.bild}><Image src={src} alt="" fill sizes="(min-width: 900px) 60vw, 100vw" quality={86} style={{ objectPosition: fokus }} /></span>
              <span className={css.text}><span className="mellan">{t(`verktyg.${namn}.namn`)}</span><span>{t(`verktyg.${namn}.text`)}</span></span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
