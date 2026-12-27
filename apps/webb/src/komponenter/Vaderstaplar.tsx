import type { Timme } from "@kardua/passform";
import css from "./Vaderstaplar.module.css";

/** Dagens väder. Stapeln är regnet i mm, siffran är graderna. */
export function Vaderstaplar({ timmar, etikett }: { timmar: Timme[]; etikett: string }) {
  const dag = timmar.filter((t) => t.tim >= 8 && t.tim <= 18 && t.tim % 2 === 0);
  const topp = Math.max(1.2, ...dag.map((t) => t.mm));
  return (
    <figure className={css.vader} role="img" aria-label={etikett}>
      {dag.map((t) => (
        <span key={t.tim}>
          <b>{Math.round(t.grad)}°</b>
          <i style={{ height: `${Math.max(2, (t.mm / topp) * 78)}px` }} />
          <small>{String(t.tim).padStart(2, "0")}</small>
        </span>
      ))}
    </figure>
  );
}
