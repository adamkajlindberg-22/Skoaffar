"use client";

import { useTranslations } from "next-intl";
import Image from "next/image";
import { useEffect, useRef } from "react";
import { Link } from "@/i18n/navigation";
import { klass } from "@/lib/form";
import { sortbild, type Sort } from "@/lib/sorter";
import css from "./Sorter.module.css";

interface Props {
  sorter: Sort[];
  /** Sorten man tittar på just nu. null är hela butiken. Utelämnad visas inte vägen till alla skor. */
  vald?: Sort | null;
  /** I menyn står de i rutor, i butiken på rad. */
  rutor?: boolean;
  gor?: () => void;
}

/** Sorterna med en sko var. Alla står på samma golv och i samma skala. */
export function Sorter({ sorter, vald, rutor = false, gor }: Props) {
  const t = useTranslations();
  const ref = useRef<HTMLUListElement>(null);
  /*
   * På telefon går raden utanför skärmen. Sorten man tittar på ska synas direkt.
   * Har kunden redan dragit i raden, eller håller fingret på den, står den kvar. Annars flyttar sig skon under fingret och trycket går förlorat.
   */
  const forsta = useRef(true);
  useEffect(() => {
    const ul = ref.current;
    const har = ul?.querySelector<HTMLElement>("[aria-current]")?.parentElement;
    const rord = ul && ((forsta.current && ul.scrollLeft !== 0) || ul.matches(":active"));
    forsta.current = false;
    if (!ul || !har || rord) return;
    const vanster = har.offsetLeft - ul.offsetLeft;
    if (vanster < ul.scrollLeft || vanster + har.offsetWidth > ul.scrollLeft + ul.clientWidth) ul.scrollLeft = vanster - (ul.clientWidth - har.offsetWidth) / 2;
  }, [vald]);
  return (
    <ul ref={ref} className={klass(css.sorter, rutor && css.rutor)}>
      {vald !== undefined && <li className={css.alla}><Link href="/skor" aria-current={vald === null ? "page" : undefined} onClick={gor}><span>{t("meny.alla")}</span></Link></li>}
      {sorter.map((k) => (
        <li key={k}>
          <Link href={{ pathname: "/skor/[kategori]", params: { kategori: k } }} aria-current={k === vald ? "page" : undefined} onClick={gor}>
            <span className={css.bild}><Image src={`/bilder/${sortbild[k]}-fri.webp`} alt="" fill sizes={rutor ? "(min-width: 2000px) 260px, 190px" : "(min-width: 2000px) 200px, 130px"} loading="eager" /></span>
            <span>{t(`kategori.${k}`)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
