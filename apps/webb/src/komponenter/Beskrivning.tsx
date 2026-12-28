import css from "./Beskrivning.module.css";

/** Rader som börjar med ett streck är en lista. Se lasBeskrivning i paket/shopify. */
function Stycken({ rader, forst = false }: { rader: string[]; forst?: boolean }) {
  const ut: (string | string[])[] = [];
  for (const rad of rader) {
    const punkt = rad.startsWith("– ") ? rad.slice(2) : null;
    const sist = ut.at(-1);
    if (punkt === null) ut.push(rad); else if (Array.isArray(sist)) sist.push(punkt); else ut.push([punkt]);
  }
  return ut.map((d, i) => (Array.isArray(d) ? <ul key={i} className={css.lista}>{d.map((p, n) => <li key={n}>{p}</li>)}</ul> : <p key={i} className={forst && i === 0 ? "ingress" : undefined}>{d}</p>));
}

/** Leverantörens text. Är den lång visas början, och resten när man ber om det. */
export function Beskrivning({ text, mer }: { text: string; mer: string }) {
  const rader = text.split("\n").map((r) => r.trim()).filter(Boolean);
  if (!rader.length) return null;
  let tecken = 0;
  let kvar = rader.length;
  for (const [i, r] of rader.entries()) { tecken += r.length; if (tecken > 360) { kvar = i + 1; break; } }
  /* En enda kort rad till är inget att gömma. */
  if (rader.slice(kvar).join("").length < 120) kvar = rader.length;
  return (
    <div className={css.text}>
      <Stycken rader={rader.slice(0, kvar)} forst />
      {kvar < rader.length && <details className={css.mer}><summary>{mer}</summary><div className={css.text}><Stycken rader={rader.slice(kvar)} /></div></details>}
    </div>
  );
}
