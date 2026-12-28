import type { Timme } from "@kardua/passform";
import { useTranslations } from "next-intl";
import css from "./Vaderstaplar.module.css";

/** Dagens väder. Stapeln är regnet i mm, siffran är graderna. */
export function Vaderstaplar({ timmar, etikett }: { timmar: Timme[]; etikett: string }) {
  const t = useTranslations("dagens");
  const dag = timmar.filter((x) => x.tim >= 8 && x.tim <= 18 && x.tim % 2 === 0);
  const topp = Math.max(1.2, ...dag.map((x) => x.mm));
  return (
    <figure className={css.ram}>
      <div className={css.vader} role="img" aria-label={etikett}>
        {dag.map((x) => (
          <span key={x.tim}>
            <b>{Math.round(x.grad)}°</b>
            <i style={{ height: `${Math.max(2, (x.mm / topp) * 78)}px` }} />
            <small>{String(x.tim).padStart(2, "0")}</small>
          </span>
        ))}
      </div>
      <figcaption className="liten tyst">{t("staplar")}</figcaption>
    </figure>
  );
}
