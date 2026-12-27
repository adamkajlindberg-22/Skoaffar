"use client";

import { behover, langstaFoten } from "@kardua/passform";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import type { EnkelVag } from "@/i18n/routing";
import { somPar } from "@/lib/hylla";
import { idag, useFotpass, useGillade, useKund } from "@/lib/kund";
import { useArKlient } from "@/lib/lager";
import css from "./Verktygslada.module.css";

type Namn = "fotpasset" | "studion" | "rontgen" | "svep" | "jamfor" | "fraga" | "dagens" | "hyllan" | "skovard";
/** Fotot, och den punkt i det som alltid ska synas. Jämför visar två skor bredvid varandra. */
const verktyg: { namn: Namn; href: EnkelVag; bilder: [src: string, fokus: string][]; sizes: string }[] = [
  { namn: "fotpasset", href: "/fotpasset", bilder: [["/bilder/fotpass.webp", "62% 40%"]], sizes: "(min-width: 900px) 58vw, 100vw" },
  { namn: "studion", href: "/studion", bilder: [["/bilder/studion-trappan.webp", "46% 78%"]], sizes: "(min-width: 900px) 60vw, 80vw" },
  { namn: "rontgen", href: "/skorontgen", bilder: [["/bilder/omvag-rontgen.webp", "50% 46%"]], sizes: "(min-width: 900px) 34vw, 50vw" },
  { namn: "svep", href: "/svep", bilder: [["/bilder/svep.webp", "78% 50%"]], sizes: "(min-width: 900px) 60vw, 100vw" },
  { namn: "jamfor", href: "/jamfor", bilder: [["/bilder/omvag.webp", "50% 50%"], ["/bilder/kvarter.webp", "50% 50%"]], sizes: "(min-width: 900px) 34vw, 50vw" },
  { namn: "fraga", href: "/fraga", bilder: [["/bilder/disk.webp", "62% 88%"]], sizes: "(min-width: 900px) 60vw, 100vw" },
  { namn: "dagens", href: "/dagens-skor", bilder: [["/bilder/regn.webp", "52% 62%"]], sizes: "(min-width: 900px) 58vw, 80vw" },
  { namn: "hyllan", href: "/skohyllan", bilder: [["/bilder/hyllan-fylld.webp", "46% 50%"]], sizes: "(min-width: 900px) 58vw, 80vw" },
  { namn: "skovard", href: "/skovard", bilder: [["/bilder/skovard.webp", "60% 60%"]], sizes: "(min-width: 900px) 60vw, 80vw" },
];

/** Alla verktyg på en sida, med det kunden redan har sparat i vart och ett. */
export function Verktygslada() {
  const t = useTranslations("verktyg");
  const klient = useArKlient();
  const pass = useFotpass();
  const gillade = useGillade().length;
  const { hylla } = useKund();
  const vantar = hylla.filter((s) => behover(somPar(s), idag())).length;
  const mitt: Partial<Record<Namn, string>> = !klient ? {} : {
    ...(pass && { fotpasset: t("fotpasset.har", { namn: pass.namn, mm: langstaFoten(pass.par).fot.langd }) }),
    ...(gillade && { svep: t("svep.har", { antal: gillade }) }),
    ...(hylla.length && { hyllan: t("hyllan.har", { antal: hylla.length }) }),
    ...(vantar && { skovard: t("skovard.har", { antal: vantar }) }),
  };
  return (
    <div className={css.sida}>
      <header className="innehall">
        <h1 className="rubrik">{t("rubrik")}</h1>
        <p className="ingress">{t("ingress")}</p>
      </header>
      <ul className={css.lada}>
        {verktyg.map(({ namn, href, bilder, sizes }, i) => (
          <li key={namn} data-namn={namn}>
            <Link href={href}>
              <span className={css.bild}>{bilder.map(([src, fokus]) => <span key={src}><Image src={src} alt="" fill sizes={sizes} quality={86} preload={i < 2} style={{ objectPosition: fokus }} /></span>)}</span>
              <span className={css.text}>
                <span className="mellan">{t(`${namn}.namn`)}</span>
                <span>{t(`${namn}.text`)}</span>
                {mitt[namn] && <span className="stark">{mitt[namn]}</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
