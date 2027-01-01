"use client";

import { antalGanger } from "@kardua/passform";
import { blanda, forKlader, grad, hoppskal, matcha, matchskal, plaggen, plaggton, sittandeForst, type Klader, type Matchskal, type Plagg, type Sko } from "@kardua/shopify";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { Dela } from "@/komponenter/Dela";
import { Skokort } from "@/komponenter/Skokort";
import { Tradning } from "@/komponenter/Snore";
import { useAdress } from "@/lib/adress";
import { klass } from "@/lib/form";
import { breddI } from "@/lib/frimatt";
import { fargenAv, somPar } from "@/lib/hylla";
import type { Skorna } from "@/lib/katalog";
import { useFotpass, useKund, type Hyllsko } from "@/lib/kund";
import { useArKlient } from "@/lib/lager";
import { sitter } from "@/lib/passa";
import { piltangent } from "@/lib/rorelse";
import { skrivFraga } from "@/lib/skrivfraga";
import delat from "./Verktyg.module.css";
import { battre, Byxfoto, fargen, iFotot, type Fotosko } from "./Byxfoto";
import css from "./Matcha.module.css";
import { Hyllbild, useHyllbild } from "./Hyllbild";
import { medSkor } from "./medSkor";
import { Plaggfoto } from "./Plaggfoto";
import { Tyg } from "./Tyg";

const kladval: Klader[] = ["alla", "vardag", "fint"];
const FLEST = 8;
/** Så många skor i bredd att sista raden blir full, eller nästan. */
const iBredd = (n: number) => (n < 3 ? n : n === 4 || n > 6 ? 4 : 3);

/** Matcha. Kunden väljer färgen på plagget, byxorna i fotot byter färg och skorna som går till visas under. */
export const Matcha = medSkor(Matchningen);

function Matchningen({ skor, hela, fel }: Skorna) {
  const t = useTranslations("matcha");
  const s = useTranslations("skoval");
  const alla = useTranslations();
  const fran = useAdress().get("farg") as Plagg | null;
  const [plagg, sattPlagg] = useState<Plagg>(fran && plaggen.includes(fran) ? fran : "marin");
  /** Färgen kunden har läst ur ett eget foto. Den syns på byxorna, men skorna väljs efter plagget den liknar mest. */
  const [egen, sattEgen] = useState<{ ton: string; plagg: Plagg } | null>(null);
  const [paEgen, sattPaEgen] = useState(false);
  const [valdSko, valjSko] = useState<Fotosko | null>(null);
  const [klader, sattKlader] = useState<Klader>("alla");
  const [foto, sattFoto] = useState(false);
  const ton = paEgen && egen ? egen.ton : plaggton[plagg];
  const namn = t(`plagg.${plagg}`).toLowerCase();
  const sko = valdSko ?? battre(plagg);
  const dom = grad(plagg, fargen[sko]);
  const valj = (p: Plagg) => { sattPlagg(p); sattPaEgen(false); skrivFraga(`farg=${p}`); };

  return (
    <>
      <section className={css.scen}>
        <header className={css.topp}>
          <h1 className="rubrik">{t("rubrik")}</h1>
          <p className="ingress">{t("ingress")}</p>
        </header>
        <Byxfoto className={css.foto} ton={ton} sko={sko} text={t("scen", { plagg: t(`byxor.${plagg}`), sko: t(`skor.${fargen[sko]}`) })} />
        <div className={css.farger}>
          <div className={css.rad}>
            <p className="stark" id="plaggfarg">{t("farger")}<span className={css.valt}>: {paEgen ? t("dinFarg") : t(`plagg.${plagg}`)}</span></p>
            <button type="button" className="textknapp" onClick={() => sattFoto(true)}>{t("fota")}</button>
          </div>
          <div className={css.prover} role="radiogroup" aria-labelledby="plaggfarg" onKeyDown={piltangent}>
            {plaggen.map((p) => {
              const pa = p === plagg && !paEgen;
              return <button key={p} type="button" role="radio" aria-checked={pa} tabIndex={pa || (paEgen && p === plagg) ? 0 : -1} title={t(`plagg.${p}`)} onClick={() => valj(p)}><Tyg ton={plaggton[p]} /><span>{t(`plagg.${p}`)}</span></button>;
            })}
            {egen && <button type="button" role="radio" aria-checked={paEgen} tabIndex={paEgen ? 0 : -1} title={t("dinFarg")} onClick={() => { sattPlagg(egen.plagg); sattPaEgen(true); skrivFraga(`farg=${egen.plagg}`); }}><Tyg ton={egen.ton} /><span>{t("dinFarg")}</span></button>}
          </div>
        </div>
        <div className={css.skon}>
          <p aria-live="polite"><span className="stark">{t("paret", { namn: alla(`farg.${fargen[sko]}`), plagg: namn })}</span> {t(`dom.g${dom}`)}</p>
          <div role="radiogroup" aria-label={t("skon")} onKeyDown={piltangent}>
            {iFotot.map(([h, f]) => (
              <button key={h} type="button" role="radio" aria-checked={h === sko} tabIndex={h === sko ? 0 : -1} aria-label={alla(`farg.${f}`)} title={alla(`farg.${f}`)} onClick={() => valjSko(h)}>
                <Image src={`/bilder/${h}-fri.webp`} alt="" width={900} height={420} sizes="120px" quality={86} />
              </button>
            ))}
          </div>
        </div>
      </section>
      {hela || fel ? <Svaret skor={skor} plagg={plagg} klader={klader} sattKlader={sattKlader} /> : <div className={klass("innehall", css.svar, delat.vantar)}><Tradning text={s("hamtar")} /></div>}
      <Plaggfoto oppen={foto} stang={() => sattFoto(false)} klar={(p, farg) => { sattEgen({ ton: farg, plagg: p }); sattPlagg(p); sattPaEgen(true); sattFoto(false); skrivFraga(`farg=${p}`); }} />
    </>
  );
}

function Svaret({ skor, plagg, klader, sattKlader }: { skor: Sko[]; plagg: Plagg; klader: Klader; sattKlader: (k: Klader) => void }) {
  const t = useTranslations("matcha");
  const klient = useArKlient();
  const { hylla } = useKund();
  const pass = useFotpass();
  /* Går två par lika bra till plagget vill kunden se det som sitter. */
  const iOrdning = (l: Sko[]) => sittandeForst(blanda(l), pass && ((s) => sitter(s, pass.par)));
  const namn = t(`plagg.${plagg}`).toLowerCase();
  const { bast, bra } = matcha(plagg, forKlader(skor, klader));
  const { hoppa } = matcha(plagg, skor);
  const grupper = (["varm", "vit", "ton", "mork", "lugn"] as Matchskal[]).map((s) => [s, iOrdning(bast.filter((x) => matchskal(plagg, x.farg!) === s))] as const).filter(([, l]) => l.length).sort((a, b) => b[1].length - a[1].length);
  const mina = !klient ? [] : hylla.flatMap((s) => {
    const farg = skor.find((x) => x.handle === s.handle)?.farg ?? fargenAv(s);
    return !s.paVag && farg && s.bild && grad(plagg, farg) >= 2 ? [{ s, grad: grad(plagg, farg) }] : [];
  }).sort((a, b) => b.grad - a.grad).slice(0, 4);
  return (
    <div className={klass("innehall", css.svar)}>
      <header className={css.svarhuvud}>
        <h2 className="rubrik" aria-live="polite">{t("till", { plagg: namn })}</h2>
        <div className={delat.val} role="radiogroup" aria-label={t("klader")} onKeyDown={piltangent}>
          {kladval.map((k) => <button key={k} type="button" role="radio" aria-checked={k === klader} tabIndex={k === klader ? 0 : -1} onClick={() => sattKlader(k)}>{t(`val.${k}`)}</button>)}
        </div>
      </header>
      {mina.length > 0 && (
        <section className={css.grupp}>
          <div><h3 className="mellan">{t("har")}</h3><p>{t("harText")}</p></div>
          <ul className={css.mina}>
            {mina.map(({ s, grad: g }) => (
              <li key={s.id}>
                <Link href="/skohyllan">
                  <Minsko sko={s} />
                  <span className="stark">{s.namn}</span>
                  <span className="liten tyst">{t(`dom.g${g}`)} {t("burna", { antal: antalGanger(somPar(s)) })}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {grupper.map(([s, lista]) => <Grupp key={`${plagg}-${klader}-${s}`} rubrik={t(`skal.${s}.rubrik`)} text={t(`skal.${s}.text`)} lista={lista} />)}
      {bra.length > 0 && <Grupp key={`${plagg}-${klader}-bra`} rubrik={t("ocksa")} lista={iOrdning(bra)} />}
      {!bast.length && !bra.length && <p className="ingress">{t("ingen", { plagg: namn })}</p>}
      {hoppa.length > 0 && (
        <section className={css.hoppa}>
          <h3 className="mellan">{t("hoppa")}</h3>
          {(["nara", "strider"] as const).map((h) => {
            const f = hoppa.filter((x) => hoppskal(x) === h).map((x) => t(`skor.${x}`));
            return f.length > 0 && <p key={h}>{stor(t(`hoppa${h}`, { farger: f.join(` ${t("och")} `), plagg: namn }))}</p>;
          })}
        </section>
      )}
      <div className={delat.rad}>
        <p className="tyst">{t("tumregel")}</p>
        <Dela titel={t("titel")} text={t("till", { plagg: namn })} href={{ pathname: "/matcha", query: { farg: plagg } }} />
      </div>
    </div>
  );
}

const stor = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Skälet till vänster och skorna till höger. Fler än sex visas när man ber om det. */
function Grupp({ rubrik, text, lista }: { rubrik: string; text?: string; lista: Sko[] }) {
  const t = useTranslations("matcha");
  const [hela, visaHela] = useState(false);
  const visas = hela ? lista : lista.slice(0, FLEST);
  const ensam = lista.length === 1;
  return (
    <section className={css.grupp}>
      <div><h3 className="mellan">{rubrik}</h3>{text && <p>{text}</p>}</div>
      <div className={css.kort} data-kol={iBredd(visas.length)}>
        {visas.map((s) => <Skokort key={s.handle} sko={s} stor={ensam} sizes={ensam ? "(min-width: 900px) 66vw, 100vw" : "(min-width: 1100px) 22vw, 50vw"} />)}
        {!hela && lista.length > FLEST && <button type="button" className={klass("knapp knapp-ram", css.fler)} onClick={() => visaHela(true)}>{t("fler", { antal: lista.length - FLEST })}</button>}
      </div>
    </section>
  );
}

function Minsko({ sko }: { sko: Hyllsko }) {
  const bild = useHyllbild(sko);
  return <span className={css.minsko} style={{ maxWidth: breddI(bild.sort, bild.vitt, 240, 110) }}><Hyllbild {...bild} sizes="240px" /></span>;
}
