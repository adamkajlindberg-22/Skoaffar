import { ordmarke } from "@kardua/design";
import css from "./Ordmarke.module.css";

/** Loggan. Snöret träs genom k:et en gång per besök. */
export function Ordmarke({ stor = false, tra = false }: { stor?: boolean; tra?: boolean }) {
  return (
    <svg className={css.ordmarke} data-stor={stor || undefined} data-tra={tra || undefined} viewBox={ordmarke.viewBox} role="img" aria-label="Kardua">
      {tra && (
        <mask id="kardua-tra" maskUnits="userSpaceOnUse" x="-20" y="60" width="400" height="330">
          <path className={css.nal} d="M345 96 L285 104 L222 137 C180 158 150 168 100 172 C50 174 25 195 25 236 C25 275 48 292 92 297 C140 302 180 316 226 340 L300 378" pathLength={1} />
        </mask>
      )}
      <path className={css.bokstaver} d={ordmarke.bokstaver} />
      <path className={css.snore} d={ordmarke.snore} mask={tra ? "url(#kardua-tra)" : undefined} />
    </svg>
  );
}
