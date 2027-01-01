import { tillfallen, type Tillfalle } from "@kardua/shopify";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { klass } from "@/lib/form";
import { tillfallefoto } from "@/lib/tillfallen";
import { Foto } from "./Foto";
import css from "./Tillfallen.module.css";

/** Vad man ska göra, som foton från kant till kant. Utan `valj` leder varje foto till skorna som passar. */
export function Tillfallen({ valj, etikett }: { valj?: (x: Tillfalle) => void; etikett?: string }) {
  const t = useTranslations("meny.tillfalle");
  return (
    <ul className={klass(css.platser, !valj && css.fri)} aria-label={etikett}>
      {tillfallen.map((x, i) => {
        const inuti = (
          <>
            <Foto src={tillfallefoto[x][0]} alt="" fill sizes="(min-width: 900px) 34vw, 100vw" quality={86} preload={!!valj && i < 3} style={{ objectPosition: tillfallefoto[x][1] }} />
            <span>{t(`${x}.namn`)}</span>
          </>
        );
        return <li key={x}>{valj ? <button type="button" onClick={() => valj(x)}>{inuti}</button> : <Link href={{ pathname: "/skor", query: { q: t(`${x}.sok`) } }}>{inuti}</Link>}</li>;
      })}
    </ul>
  );
}
