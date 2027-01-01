"use client";

import { ovanform } from "@kardua/design";
import { fotFranSko, langstaFoten, storleksskal, type Fotpar } from "@kardua/passform";
import { arTillfalle, fragarKlader, grad, matchskal, plaggen, plaggton, prislage, pristak, tillfallen, valjTre, type Kategori, type Plagg, type Sits, type Sko, type Tillfalle, type Underlag, type Vader, type Valt } from "@kardua/shopify";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, type ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { Dela } from "@/komponenter/Dela";
import { Foto } from "@/komponenter/Foto";
import { Skobild } from "@/komponenter/Skobild";
import { Skokort } from "@/komponenter/Skokort";
import { Tradning } from "@/komponenter/Snore";
import { Uppifran } from "@/komponenter/Uppifran";
import { useAdress } from "@/lib/adress";
import { bcp, klass, kortnamn, skrivTal, visaPris } from "@/lib/form";
import { fokusFor } from "@/lib/fokus";
import type { Skorna } from "@/lib/katalog";
import { useFotpass } from "@/lib/kund";
import { useArKlient } from "@/lib/lager";
import { basta, doma, harMatt } from "@/lib/passa";
import { piltangent } from "@/lib/rorelse";
import { skrivSteg } from "@/lib/skrivfraga";
import { tillfallefoto } from "@/lib/tillfallen";
import { valjstegen } from "@/lib/valjstegen";
import { battre, Byxfoto, fargen } from "./Byxfoto";
import { medSkor } from "./medSkor";
import { Tyg } from "./Tyg";
import css from "./Valj.module.css";
import v from "./Verktyg.module.css";

/** "nej" betyder att kunden har svarat att hon inte vet, eller att det inte spelar någon roll. */
const NEJ = "nej";
type Falt = "for" | "till" | "storlek" | "max";
const falten: Falt[] = ["for", "till", "storlek", "max"];
const finaSorter = new Set<Sko["kategori"]>(["finskor", "loafers", "pumps", "ballerinor"]);

/** Foten hos den som brukar ha en viss storlek. */
const brukar = (eu: number): Fotpar => { const fot = fotFranSko(eu, "sneaker", "sitter"); return { vanster: fot, hoger: fot, metod: "sko" }; };
const sitsen = (sko: Sko, par: Fotpar | null): Sits => {
  if (!par || !harMatt(sko)) return "okand";
  const p = basta(sko, par)?.passning;
  return p === "sitter" ? "sitter" : p === "tajt" || p === "rymlig" ? "nara" : "sitter_inte";
};

/** Hjälp mig välja. Fyra frågor i varsin miljö, och sedan ett par med skälen. Svaren står i adressen, så att bakåtknappen går till förra frågan. */
export const Valj = medSkor(Valet);

function Valet({ skor, hela, fel }: Skorna) {
  const t = useTranslations("valj");
  const alla = useTranslations();
  const sprak = useLocale() as "sv" | "en";
  const redo = hela || fel;
  const klient = useArKlient();
  const sparat = useFotpass();
  const pass = klient ? sparat : null;
  const adress = useAdress();
  const topp = useRef<HTMLHeadingElement>(null);

  const [f, p, s, m] = falten.map((x) => adress.get(x));
  const tillfalle = arTillfalle(f) ? f : null;
  const plagg = p && plaggen.includes(p as Plagg) ? (p as Plagg) : null;
  const eu = s && Number(s) >= 30 && Number(s) <= 52 ? Number(s) : null;
  const max = m && Number(m) > 0 ? Number(m) : null;
  const klader = !tillfalle || fragarKlader(tillfalle);
  const besvarad: Record<Falt, boolean> = { for: !!tillfalle, till: !klader || plagg !== null || p === NEJ, storlek: !!pass || eu !== null || s === NEJ, max: max !== null || m === NEJ };
  const sort = adress.get("sort") as Kategori | null;
  const kvar = falten.filter((x) => (x !== "till" || klader) && (x !== "storlek" || !pass));
  const nu = kvar.find((x) => !besvarad[x]) ?? null;

  const skriv = (andra: Partial<Record<Falt, string | null>>) => {
    const q = new URLSearchParams();
    for (const x of falten) { const varde = x in andra ? andra[x] : adress.get(x); if (varde) q.set(x, varde); }
    if (sort && !("for" in andra)) q.set("sort", sort);
    return q.toString();
  };
  const svara = (x: Falt, varde: string | null) => skrivSteg(skriv({ [x]: varde }));

  /* Nästa fråga börjar överst, och skärmläsaren läser den. */
  const forra = useRef(nu);
  useEffect(() => {
    if (forra.current === nu) return;
    forra.current = nu;
    scrollTo({ top: 0, behavior: "instant" });
    topp.current?.focus({ preventScroll: true });
  }, [nu]);
  useEffect(() => { if (valjstegen.las().fraga) valjstegen.skriv({ fraga: "" }); }, []);

  const par = pass?.par ?? (eu ? brukar(eu) : null);
  const sits = (sko: Sko) => sitsen(sko, par);
  const steg = <p className={v.steg}><span>{t("steg", { nr: nu ? kvar.indexOf(nu) + 1 : 1, antal: kvar.length })}</span>{nu && nu !== kvar[0] && <button type="button" className="textknapp" onClick={() => svara(kvar[kvar.indexOf(nu) - 1]!, null)}>{t("forra")}</button>}</p>;
  const rubrik = (text: string) => <h1 className="rubrik" ref={topp} tabIndex={-1}>{text}</h1>;

  if (!tillfalle || nu === "for") return (
    <section className={css.forst}>
      <header className={`innehall ${css.huvud}`}>{steg}{rubrik(t("for.rubrik"))}</header>
      <ul className={css.platser} aria-label={t("for.alt")}>
        {tillfallen.map((x, i) => (
          <li key={x}>
            <button type="button" onClick={() => svara("for", x)}>
              <Foto src={tillfallefoto[x][0]} alt="" fill sizes="(min-width: 900px) 34vw, 100vw" quality={86} preload={i < 3} style={{ objectPosition: tillfallefoto[x][1] }} />
              <span>{alla(`meny.tillfalle.${x}.namn`)}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );

  if (nu === "till") {
    const visat = plagg ?? "marin";
    return (
      <Fraga bild={<Byxfoto className={css.foto} ton={plaggton[visat]} sko={battre(visat)} text={t("till.scen", { plagg: alla(`matcha.byxor.${visat}`), sko: alla(`matcha.skor.${fargen[battre(visat)]}`) })} />}>
        {steg}{rubrik(t("till.rubrik"))}
        <p className="ingress">{t("till.text")}</p>
        <div className={css.prover}>{plaggen.map((x) => <button key={x} type="button" onClick={() => svara("till", x)}><Tyg ton={plaggton[x]} /><span>{alla(`matcha.plagg.${x}`)}</span></button>)}</div>
        <button type="button" className="textknapp" onClick={() => svara("till", NEJ)}>{t("till.hoppa")}</button>
      </Fraga>
    );
  }

  if (nu === "storlek") {
    const storlekar = [...new Set(skor.flatMap((x) => x.storlekar.map((y) => y.eu)))].sort((a, b) => a - b);
    return (
      <Fraga bild={<Still src="/bilder/fotpass.webp" fokus="62% 40%" />}>
        {steg}{rubrik(t("storlek.rubrik"))}
        <p className="ingress">{t("storlek.text")}</p>
        <div className={css.siffror}>{storlekar.map((x) => <button key={x} type="button" onClick={() => svara("storlek", String(x))}>{skrivTal(x, sprak)}</button>)}</div>
        <div className={v.rad}>
          <Link href="/fotpasset" className="textknapp" onClick={() => valjstegen.skriv({ fraga: skriv({}) })}>{t("storlek.mat")}</Link>
          <button type="button" className="textknapp" onClick={() => svara("storlek", NEJ)}>{t("storlek.hoppa")}</button>
        </div>
      </Fraga>
    );
  }

  if (nu === "max") {
    const antal = (tak: number | null) => valjTre(skor, { for: tillfalle, till: klader ? plagg : null, max: tak }, sits).antal;
    return (
      <Fraga bild={<Still src="/bilder/disk.webp" fokus="68% 88%" />}>
        {steg}{rubrik(t("max.rubrik"))}
        <p className="ingress">{t("max.text")}</p>
        <div className={css.priser}>
          {[...pristak, null].map((tak) => (
            <button key={tak ?? 0} type="button" onClick={() => svara("max", tak === null ? NEJ : String(tak))}>
              <span className="stark">{tak === null ? t("max.fritt") : t("max.hogst", { pris: visaPris({ belopp: tak, valuta: "SEK" }, sprak) })}</span>
              {redo && <span className="tyst">{t("max.antal", { antal: antal(tak) })}</span>}
            </button>
          ))}
        </div>
      </Fraga>
    );
  }

  /* Rådet ges först när alla skor är framme. Annars kunde det bytas mitt framför kunden. */
  if (!redo) return <Fraga bild={<Still src="/bilder/disk.webp" fokus="68% 88%" />}><Tradning text={alla("skoval.hamtar")} /></Fraga>;

  const { val, stammer, antal, sorter } = valjTre(skor, { for: tillfalle, till: klader ? plagg : null, max }, sits, sort);
  const valjSort = (x: Kategori | null) => { const q = new URLSearchParams(skriv({})); if (x) q.set("sort", x); else q.delete("sort"); skrivSteg(q.toString()); };
  const [forst, ...andra] = val;
  const dina = [
    { falt: "for" as const, text: alla(`meny.tillfalle.${tillfalle}.namn`) },
    ...(klader ? [{ falt: "till" as const, text: plagg ? alla(`matcha.plagg.${plagg}`) : t("svar.klader") }] : []),
    ...(pass ? [] : [{ falt: "storlek" as const, text: eu ? t("svar.storlek", { storlek: skrivTal(eu, sprak) }) : t("svar.fotter") }]),
    { falt: "max" as const, text: max ? t("max.hogst", { pris: visaPris({ belopp: max, valuta: "SEK" }, sprak) }) : t("svar.fritt") },
  ];
  const sok = [alla(`meny.tillfalle.${tillfalle}.sok`), klader && plagg && t("svar.sokPlagg", { plagg: alla(`matcha.byxor.${plagg}`) }), max && t("svar.sokPris", { pris: max })].filter(Boolean).join(" ");
  const andrarad = (
    <div className={css.dina}>
      <p className="liten tyst">{t("svar.dina")}</p>
      <div className={v.val} role="group" aria-label={t("svar.dina")}>
        {dina.map((d) => <button key={d.falt} type="button" aria-label={t("svar.andra", { svar: d.text })} onClick={() => svara(d.falt, null)}>{d.text}</button>)}
        {pass && <Link href="/fotpasset" className={css.lapp}>{alla("verktyg.fotpasset.har", { namn: pass.namn, mm: langstaFoten(pass.par).fot.langd })}</Link>}
      </div>
    </div>
  );
  if (!forst) return <Fraga bild={<Still src="/bilder/disk.webp" fokus="68% 88%" />}>{rubrik(t("svar.tomt"))}{andrarad}<Link href="/skor" className="knapp knapp-ram">{alla("skoval.tillButiken")}</Link></Fraga>;

  const b = par ? basta(forst.sko, par) : null;
  const storlek = b && forst.sko.storlekar.find((x) => x.eu === b.storlek.eu);
  const dom = par && storlek?.matt ? doma(forst.sko, storlek, par) : null;
  const skoadress = { pathname: "/skor/[kategori]/[sko]", params: { kategori: forst.sko.kategori, sko: forst.sko.handle }, ...(b && !pass && { query: { storlek: b.storlek.eu } }) } as const;
  return (
    <>
      <section className={css.svar}>
        <div className={css.foto}><Skobild key={forst.sko.handle} bilder={forst.sko.bilder} bild="par" ruta={1} alt={forst.sko.alt[sprak]} sizes="(min-width: 900px) 111vw, 100vw" quality={86} preload style={{ objectPosition: fokusFor(forst.sko) }} /></div>
        <div className={css.text}>
          {!stammer && <p className="ingress">{t("svar.narmast")}</p>}
          <h1 className="hero-rubrik" data-lang={kortnamn(forst.sko.namn).split(/\s/).some((o) => o.length > 8) || undefined} ref={topp} tabIndex={-1}>{t("svar.rubrik", { namn: kortnamn(forst.sko.namn) })}</h1>
          <Skalen v={forst} tillfalle={tillfalle} plagg={klader ? plagg : null} par={par} eu={eu} egna={!!pass} />
          <div className={v.rad}>
            <Link href={skoadress} className="knapp">{b ? t("svar.seI", { namn: kortnamn(forst.sko.namn), storlek: skrivTal(b.storlek.eu, sprak) }) : t("svar.se", { namn: kortnamn(forst.sko.namn) })}</Link>
            <Dela titel={t("titel")} text={t("svar.rubrik", { namn: kortnamn(forst.sko.namn) })} href={{ pathname: "/hjalp-mig-valja", query: Object.fromEntries(new URLSearchParams(skriv({}))) }} />
            <button type="button" className="textknapp" onClick={() => skrivSteg("")}>{t("svar.omigen")}</button>
          </div>
          {andrarad}
          {sorter.length > 1 && (
            <div className={css.dina}>
              <p className="liten tyst">{t("svar.sort")}</p>
              <div className={v.val} role="group" aria-label={t("svar.sort")}>
                {[null, ...sorter].map((x) => <button key={x ?? "alla"} type="button" aria-pressed={x === (sort && sorter.includes(sort) ? sort : null)} onClick={() => valjSort(x)}>{x ? alla(`kategori.${x}`) : t("svar.allaSorter")}</button>)}
              </div>
            </div>
          )}
        </div>
      </section>
      {dom && (
        <section className={css.inuti} data-ljus="rontgen">
          <div className={css.vy}><Uppifran fot={langstaFoten(par!).fot.langd} sko={dom.storlek.inreLangd} form={ovanform(forst.sko.typ, forst.sko.material.ovandel)} storlek={dom.storlek.eu} sizes="(min-width: 900px) 55vw, 100vw" /></div>
          <div className={v.hog}>
            <h2 className="rubrik">{t("svar.sitter")}</h2>
            <p className="ingress">{pass && `${alla(`passning.${dom.passning}`, { storlek: skrivTal(dom.storlek.eu, sprak) })}. `}{dom.luft >= 0 ? alla(`passning.luft${!pass || dom.sida === "lika" ? "Lika" : dom.sida === "vanster" ? "Vanster" : "Hoger"}`, { mm: dom.luft }) : alla("passning.ingenLuft", { mm: -dom.luft })}</p>
            {!pass && <p>{t("skal.brukar", { storlek: skrivTal(dom.storlek.eu, sprak), eu: skrivTal(eu!, sprak) })} <Link href="/fotpasset" onClick={() => valjstegen.skriv({ fraga: skriv({ storlek: null }) })}>{t("storlek.mat")}</Link></p>}
            <p className="liten tyst">{alla("passning.ingenRontgen")}</p>
          </div>
        </section>
      )}
      <section className={klass("innehall", css.fler)}>
        {andra.length > 0 && (
          <>
            <h2 className="rubrik">{t("svar.eller", { antal: andra.length })}</h2>
            <ul>
              {andra.map((x) => (
                <li key={x.sko.handle}>
                  <Skokort sko={x.sko} storlek={!pass && par ? (basta(x.sko, par)?.storlek.eu ?? null) : null} sizes="50vw" />
                  <Skalen v={x} tillfalle={tillfalle} plagg={klader ? plagg : null} par={par} eu={eu} egna={!!pass} kort />
                </li>
              ))}
            </ul>
          </>
        )}
        <div className={v.rad}>
          {antal > val.length && <Link href={{ pathname: "/skor", query: { q: sok, ...(pass && { sitter: 1 }) } }} className="knapp knapp-ram">{t("svar.fler")}</Link>}
          <Link href="/fraga" className="textknapp">{t("svar.fraga")}</Link>
        </div>
      </section>
    </>
  );
}

const Still = ({ src, fokus }: { src: string; fokus: string }) => <div className={css.foto}><Foto src={src} alt="" fill sizes="(min-width: 900px) 111vw, 100vw" quality={86} preload style={{ objectPosition: fokus }} /></div>;

/** Fotot till vänster från kant till kant, frågan till höger. På telefonen ligger fotot överst. */
const Fraga = ({ bild, children }: { bild: ReactNode; children: ReactNode }) => <section className={css.fraga}>{bild}<div className={css.text}>{children}</div></section>;

/** Varför just det här paret: vad det är gjort för, färgen, hur det sitter och priset. Bara sådant som står i skons uppgifter eller i våra tumregler. */
function Skalen({ v: x, tillfalle, plagg, par, eu, egna, kort }: { v: Valt; tillfalle: Tillfalle; plagg: Plagg | null; par: Fotpar | null; eu: number | null; egna: boolean; kort?: boolean }) {
  const t = useTranslations("valj.skal");
  const alla = useTranslations();
  const sprak = useLocale() as "sv" | "en";
  const { sko } = x;
  const lista = (n: "vader" | "underlag", bara?: readonly (Vader | Underlag)[]) => {
    const med = (sko[n] as readonly (Vader | Underlag)[]).filter((y) => !bara || bara.includes(y));
    return med.length ? new Intl.ListFormat(bcp(sprak)).format(med.map((y) => alla(`${n}.${y}` as "vader.regn").toLocaleLowerCase(sprak))) : "";
  };
  const vader = lista("vader", tillfalle === "sommar" ? ["varme"] : ["regn", "slask", "minusgrader"]);
  const underlag = lista("underlag", tillfalle === "hemma" ? ["inne"] : undefined);
  const fin = finaSorter.has(sko.kategori) ? "fin" : "ledig";
  const gjord = tillfalle === "kontor" || tillfalle === "fest" ? t(`${tillfalle}_${fin}`)
    : tillfalle === "regn" ? t("klarar", { lista: vader })
    : tillfalle === "sommar" ? t("gjord", { lista: vader })
    : tillfalle === "skog" && vader && underlag ? t("klarargjord", { vader, underlag })
    : underlag ? t("gjord", { lista: underlag }) : null;
  const farg = !plagg || !sko.farg ? null
    : x.krock ? t("fargen", { plagg: alla(`matcha.plagg.${plagg}`).toLocaleLowerCase(sprak), dom: alla(`matcha.dom.g${grad(plagg, sko.farg)}`).toLocaleLowerCase(sprak) })
    : `${alla(`matcha.skal.${matchskal(plagg, sko.farg)}.rubrik`)}. ${kort ? "" : alla(`matcha.skal.${matchskal(plagg, sko.farg)}.text`)}`.trim();
  const b = par ? basta(sko, par) : null;
  const skriv = (n: number) => skrivTal(n, sprak);
  const passar = !par ? t("vetInte") : !harMatt(sko) ? t("saknas")
    : egna ? `${b ? alla(`passning.${b.passning}`, { storlek: skriv(b.storlek.eu) }) : alla("passning.ingenSitterAndra")}.`
    : !b || x.sits === "sitter_inte" ? t("ingenBrukar", { eu: skriv(eu!) })
    : x.sits === "nara" ? t("brukarNara", { storlek: skriv(b.storlek.eu), eu: skriv(eu!), dom: t(b.passning === "tajt" ? "tajt" : "rymlig") })
    : t("brukar", { storlek: skriv(b.storlek.eu), eu: skriv(eu!) });
  const annan = !egna && b && x.sits !== "sitter_inte" ? storleksskal(eu!, b.storlek, sko.typ) : null;
  const passform = annan ? `${passar} ${t(`varfor.${annan}`)}` : passar;
  const p = prislage(sko);
  const pris = <>{p.fran ? alla("pris.fran", { pris: visaPris(p.nu, sprak) }).replace(/^./, (x) => x.toUpperCase()) : visaPris(p.nu, sprak)}. {x.over > 0 && t("over", { pris: visaPris({ belopp: x.over, valuta: sko.pris.valuta }, sprak) })}</>;
  /* På korten står passformen och priset redan. */
  const rader = kort ? [gjord, farg, x.over > 0 && t("over", { pris: visaPris({ belopp: x.over, valuta: sko.pris.valuta }, sprak) }), !egna && par && passform] : [gjord, farg, passform, pris];
  return <ul className={kort ? css.kortskal : css.skal}>{rader.map((r, i) => r && <li key={i}>{r}</li>)}</ul>;
}
