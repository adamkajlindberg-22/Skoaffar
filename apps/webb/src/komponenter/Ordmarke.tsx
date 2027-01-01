import { ordmarke } from "@kardua/design";
import css from "./Ordmarke.module.css";

/** Loggan. Snöret träs genom k:et en gång per besök. */
export function Ordmarke({ stor = false, tra = false }: { stor?: boolean; tra?: boolean }) {
  return (
    <svg className={css.ordmarke} data-stor={stor || undefined} data-tra={tra || undefined} viewBox={ordmarke.viewBox} role="img" aria-label="Kardua">
      {tra && (
        <mask id="kardua-tra" maskUnits="userSpaceOnUse" x="-30" y="40" width="460" height="370">
          <path className={css.nal} d={ordmarke.nal} pathLength={1} />
        </mask>
      )}
      <path className={css.bokstaver} d={ordmarke.bokstaver} />
      <path className={css.snore} d={ordmarke.snore} mask={tra ? "url(#kardua-tra)" : undefined} />
    </svg>
  );
}
