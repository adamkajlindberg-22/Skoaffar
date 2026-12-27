import { Fragment, type ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import type { EnkelVag } from "@/i18n/routing";
import type { Del } from "@/innehall";
import css from "./Text.module.css";

const LANK = /\[([^\]]+)\]\((\/[a-z-]*)\)/g;

/** Text med länkar skrivna som [text](/vag). Vägen översätts till sidans språk. */
export function medLankar(text: string): ReactNode {
  const ut: ReactNode[] = [];
  let sist = 0;
  for (const m of text.matchAll(LANK)) {
    ut.push(text.slice(sist, m.index), <Link key={m.index} href={m[2] as EnkelVag}>{m[1]}</Link>);
    sist = m.index + m[0].length;
  }
  return <>{ut.map((x, i) => <Fragment key={i}>{x}</Fragment>)}{text.slice(sist)}</>;
}

/** Avsnitten på en textsida, med en innehållslista bredvid när de är många. */
export function Avsnitt({ delar, etikett }: { delar: Del[]; etikett: string }) {
  return (
    <div className={css.text}>
      {delar.length > 3 && (
        <nav className={css.lista} aria-label={etikett}>
          <ul>{delar.map((d) => <li key={d.id}><a href={`#${d.id}`}>{d.rubrik}</a></li>)}</ul>
        </nav>
      )}
      <div className={css.delar}>
        {delar.map((d) => (
          <section key={d.id} id={d.id} aria-labelledby={`${d.id}-r`}>
            <h2 className="mellan" id={`${d.id}-r`}>{d.rubrik}</h2>
            {d.stycken.map((s, i) => {
              if (typeof s === "string") return <p key={i}>{medLankar(s)}</p>;
              if ("steg" in s) return <ol key={i} className={css.steg}>{s.steg.map((r) => <li key={r}>{medLankar(r)}</li>)}</ol>;
              return <ul key={i} className={css.punkter}>{s.map((r) => <li key={r}>{medLankar(r)}</li>)}</ul>;
            })}
          </section>
        ))}
      </div>
    </div>
  );
}
