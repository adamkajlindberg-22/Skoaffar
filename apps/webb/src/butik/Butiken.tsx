"use client";

import { bristFor, sokNara, type Sko } from "@kardua/shopify";
import { useLocale, useTranslations } from "next-intl";
import { useAdress } from "@/lib/adress";
import { useMemo, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { useBristtext } from "@/komponenter/brist";
import { Fragaruta } from "@/komponenter/Fragaruta";
import { Onskelista, useOnskan } from "@/komponenter/Onskelista";
import { Ruta } from "@/komponenter/Ruta";
import { Skokort } from "@/komponenter/Skokort";
import { Sorter } from "@/komponenter/Sorter";
import { Vems } from "@/komponenter/Vems";
import { antalFilter, filtrera, lasFilter, listfalt, skrivFilter, sorteringar, valFor, type Filter, type Listfalt } from "@/lib/filter";
import { skrivTal, visaPris } from "@/lib/form";
import { useFotpass, useGillade, useVems } from "@/lib/kund";
import { useArKlient } from "@/lib/lager";
import { skrivFraga } from "@/lib/skrivfraga";
import { sorterI, type Sort } from "@/lib/sorter";
import { useTidigText } from "@/lib/tidigt";
import css from "./Butiken.module.css";

const ordbok: Record<Listfalt, "kategori" | "underlag" | "vader" | "material" | "farg" | "lastord"> = { kategori: "kategori", underlag: "underlag", vader: "vader", material: "material", farg: "farg", last: "lastord" };

/** Listan. Kategorin kommer ur adressen, resten ur filtren. */
export function Butiken({ skor, kategori, rubrik, text: ingress }: { skor: Sko[]; kategori?: Sort; rubrik?: string; text?: string }) {
  const t = useTranslations();
  const sprak = useLocale();
  const params = useAdress();
  const pass = useFotpass();
  const vems = useVems();
  const sparade = useGillade();
  const klient = useArKlient();
  const gillade = klient ? sparade.filter((h) => skor.some((s) => s.handle === h)) : [];
  const [panel, sattPanel] = useState(false);
  const filter = useMemo(() => lasFilter(new URLSearchParams(params.toString())), [params]);
  const mina = useMemo(() => (kategori ? skor.filter((s) => s.kategori === kategori) : skor), [skor, kategori]);
  const { skor: visa, dolda, utanMatt } = useMemo(() => filtrera(mina, filter, pass?.par ?? null, sparade), [mina, filter, pass, sparade]);
  const [text, sattText] = useState(filter.q);
  const [forraQ, sattForra] = useState(filter.q);
  if (forraQ !== filter.q) { sattForra(filter.q); sattText(filter.q); }

  const falt = useRef<HTMLInputElement>(null);
  useTidigText(falt, sattText);

  const andra = (f: Partial<Filter>) => {
    skrivFraga(skrivFilter({ ...filter, ...f }));
  };
  const vaxla = (l: Listfalt, v: string) => andra({ listor: { ...filter.listor, [l]: filter.listor[l].includes(v) ? filter.listor[l].filter((x) => x !== v) : [...filter.listor[l], v] } });
  const rensa = () => andra({ listor: { kategori: [], underlag: [], vader: [], material: [], farg: [], last: [] }, storlek: null, maxPris: null, maxKlack: null, maxDagar: null });
  const antal = antalFilter(filter);
  const onskan = useOnskan();
  const lista = filter.urval.length > 0 ? onskan : null;
  /* Bad kunden om en sort, färg eller läst som vi inte har? Då säger vi det, i stället för att visa andra utan ett ord. */
  const brist = useMemo(() => bristFor(skor, filter.q, visa), [skor, filter.q, visa]);
  const bristtext = useBristtext(skor);
  const sitterPa = !!pass && filter.sitter !== false;
  const kategorier = useMemo(() => sorterI(skor), [skor]);
  const eu = [...new Set(mina.flatMap((s) => s.storlekar.map((x) => x.eu)))].sort((a, b) => a - b);
  const dyrast = Math.max(...mina.map((s) => s.pris.belopp), 0);
  const prissteg = [1000, 1200, 1500, 2000].filter((p) => p < dyrast + 300);

  /** Det som är valt, ett i taget, så att det syns och går att ta bort utan att öppna rutan. */
  const valda: [namn: string, bort: () => void][] = [
    ...(filter.storlek ? [[`${t("butik.storlek")} ${skrivTal(filter.storlek, sprak)}`, () => andra({ storlek: null })] as [string, () => void]] : []),
    ...listfalt.flatMap((l) => filter.listor[l].map((v): [string, () => void] => [t(`${ordbok[l]}.${v}` as "farg.vit"), () => vaxla(l, v)])),
    ...(filter.maxPris ? [[t("butik.hogst", { varde: visaPris({ belopp: filter.maxPris, valuta: "SEK" }, sprak) }), () => andra({ maxPris: null })] as [string, () => void]] : []),
    ...(filter.maxKlack ? [[`${t("butik.klack")} ${t("butik.hogst", { varde: `${filter.maxKlack} mm` }).toLowerCase()}`, () => andra({ maxKlack: null })] as [string, () => void]] : []),
    ...(filter.maxDagar ? [[t("butik.dagar", { antal: filter.maxDagar }), () => andra({ maxDagar: null })] as [string, () => void]] : []),
  ];
  const nara = useMemo(() => (visa.length || !filter.q ? null : sokNara(mina, filter.q)), [visa, mina, filter.q]);

  const fa = visa.length < 3;
  /* Vart nionde kort är stort, så länge det finns skor nog att ställa bredvid det. */
  const arStor = (i: number) => i % 9 === 0 && visa.length - i > 4;
  const storaKort = visa.filter((_, i) => arStor(i)).length;
  /** Hur många rutor som är tomma på sista raden. extra: hur många fler rutor ett stort kort tar. På telefon står det på en egen rad. */
  const rest = (kolumner: number, extra: number) => (kolumner - ((visa.length + storaKort * extra) % kolumner)) % kolumner;

  return (
    <div className={`innehall ${css.sida}`} data-under={rubrik ? undefined : ""}>
      <header className={css.topp}>
        {rubrik && <div className={css.rubrik}>
          <div className={css.hrad}>
            <h1 className="rubrik">{!lista ? rubrik : lista.namn ? t("onskelista.fran", { namn: lista.namn }) : t("onskelista.utanNamn")}</h1>
            {!lista && <Link href="/hjalp-mig-valja" className="textknapp">{t("sokning.verktygsnamn.valj")}</Link>}
          </div>
          {lista ? <p className="ingress">{lista.par ? t("onskelista.fotter", { v: lista.par.vanster.langd, h: lista.par.hoger.langd }) : t("onskelista.ingaFotter")}</p> : ingress && <p className="ingress">{ingress}</p>}
        </div>}
        <form role="search" className={css.sok} data-tom={!filter.q || undefined} onSubmit={(e) => { e.preventDefault(); andra({ q: text.trim() }); }}>
          <label htmlFor="butiksok" className="dold">{t("sokning.etikett")}</label>
          <input ref={falt} id="butiksok" type="search" className="inmatning" value={text} maxLength={300} placeholder={t("sokning.platshallare")} enterKeyHint="search" onChange={(e) => { sattText(e.target.value); if (!e.target.value) andra({ q: "" }); }} />
          <button type="submit" className="knapp knapp-ram">{t("meny.sok")}</button>
        </form>
      </header>

      <nav aria-label={t("butik.kategorier")}>
        <Sorter sorter={kategorier} vald={kategori ?? null} />
      </nav>

      <div className={css.vanster}>
        {pass
          ? <button type="button" className="knapp knapp-ram" aria-pressed={sitterPa} onClick={() => andra({ sitter: !sitterPa })}>{t("butik.sitter", { namn: vems })}</button>
          : <Link href="/fotpasset" className="knapp knapp-ram">{t("start.skor.mat")}</Link>}
        {(gillade.length > 0 || filter.gillade) && <button type="button" className="knapp knapp-ram" aria-pressed={filter.gillade} onClick={() => andra({ gillade: !filter.gillade })}>{t("butik.gillade", { antal: gillade.length })}</button>}
        {filter.urval.length > 0 && <button type="button" className="knapp knapp-ram" aria-pressed="true" onClick={() => andra({ urval: [] })}>{t("butik.urval", { antal: skor.filter((s) => filter.urval.includes(s.handle)).length })}</button>}
        <button type="button" className="knapp knapp-ram" onClick={() => sattPanel(true)}>{antal ? t("butik.filterAntal", { antal }) : t("butik.filter")}</button>
        <Vems />
      </div>

      {valda.length > 0 && (
        <ul className={css.valda} aria-label={t("butik.valda")}>
          {valda.map(([namn, bort]) => <li key={namn}><button type="button" onClick={bort} aria-label={t("butik.taBort", { namn })}>{namn}<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" /></svg></button></li>)}
        </ul>
      )}

      <div className={css.rad}>
        <p className={css.antal} role="status">{t("butik.antal", { antal: visa.length })}</p>
        <label className={css.sort}>
          <span className="dold">{t("butik.sortera")}</span>
          <select value={filter.sort} onChange={(e) => andra({ sort: e.target.value as Filter["sort"] })}>
            {sorteringar.map((s) => <option key={s} value={s}>{t(`butik.sort.${s}`)}</option>)}
          </select>
        </label>
      </div>

      {filter.gillade && gillade.length > 0 && <Onskelista skor={gillade} />}
      {brist && <p className={`${css.antal} ${css.dolda}`}>{bristtext(brist)}</p>}
      {sitterPa && dolda + utanMatt > 0 && (
        <p className={`${css.antal} ${css.dolda}`}>{dolda > 0 && `${t("butik.dolda", { antal: dolda, namn: vems })} `}{utanMatt > 0 && t(dolda ? "butik.utanMatt" : "butik.utanMattBara", { antal: utanMatt })} <button type="button" className={css.inlank} onClick={() => andra({ sitter: false })}>{t("butik.visaAlla")}</button></p>
      )}

      {visa.length > 0 ? (
        <div className={css.ram}>
          <div className={css.rutnat} data-fa={fa || undefined}>
            {visa.map((s, i) => {
              const stor = arStor(i);
              return <Skokort key={s.handle} sko={s} forst={i < 3} stor={stor} andras={lista?.par} storlek={filter.storlek} className={stor ? css.stor : undefined} sizes={stor || fa ? "(min-width: 900px) 98vw, 136vw" : undefined} />;
            })}
            {/* Sista raden blir aldrig halv: rutan fyller det som är över, olika mycket beroende på hur många skor som får plats i bredd. */}
            <Fragaruta className={css.fyll} over={{ r4: rest(fa ? 2 : 4, 3), r3: rest(fa ? 2 : 3, 3), r2: fa ? 1 : rest(2, -1) }} />
          </div>
        </div>
      ) : (
        <div className={css.tom}>
          <p className="ingress">{t(filter.gillade && !gillade.length ? "butik.ingaGillade" : "butik.inga")}</p>
          <div className={css.vanster}>
            {filter.gillade && !gillade.length && <Link href="/svep" className="knapp">{t("butik.tillSvep")}</Link>}
            {(antal > 0 || filter.q || filter.urval.length > 0 || (filter.gillade && gillade.length > 0)) && <button type="button" className="knapp" onClick={() => { rensa(); skrivFraga(""); }}>{t("butik.rensa")}</button>}
            <Link href={{ pathname: "/fraga", query: filter.q ? { q: filter.q } : {} }} className="knapp knapp-ram">{t("sokning.fragaOss")}</Link>
          </div>
          {nara && <div className={css.nara}><p className="stark">{t("sokning.nara")}</p><Skokort sko={nara} sizes="(min-width: 700px) 340px, 80vw" /></div>}
        </div>
      )}
      {skor.some((s) => s.exempel) && <p className="liten tyst">{t("gemensamt.exempel")}</p>}

      <Ruta oppen={panel} stang={() => sattPanel(false)} rubrik={t("butik.filter")}>
        <div className={css.filter}>
          <Grupp rubrik={t("butik.storlek")}>
            {eu.map((s) => <Val key={s} pa={filter.storlek === s} gor={() => andra({ storlek: filter.storlek === s ? null : s })}>{String(s).replace(".", ",")}</Val>)}
          </Grupp>
          {listfalt.filter((l) => l !== "kategori" || !kategori).map((l) => (
            <Grupp key={l} rubrik={t(`butik.falt.${l}`)}>
              {valFor(mina, l).map((v) => <Val key={v} pa={filter.listor[l].includes(v)} gor={() => vaxla(l, v)}>{t(`${ordbok[l]}.${v}` as "farg.vit")}</Val>)}
            </Grupp>
          ))}
          <Grupp rubrik={t("butik.pris")}>{prissteg.map((p) => <Val key={p} pa={filter.maxPris === p} gor={() => andra({ maxPris: filter.maxPris === p ? null : p })}>{t("butik.hogst", { varde: visaPris({ belopp: p, valuta: "SEK" }, sprak) })}</Val>)}</Grupp>
          <Grupp rubrik={t("butik.klack")}>{[10, 30, 40].map((p) => <Val key={p} pa={filter.maxKlack === p} gor={() => andra({ maxKlack: filter.maxKlack === p ? null : p })}>{t("butik.hogst", { varde: `${p} mm` })}</Val>)}</Grupp>
          <Grupp rubrik={t("butik.leverans")}>{[10, 14].map((p) => <Val key={p} pa={filter.maxDagar === p} gor={() => andra({ maxDagar: filter.maxDagar === p ? null : p })}>{t("butik.dagar", { antal: p })}</Val>)}</Grupp>
        </div>
        <div className={css.fot}>
          <button type="button" className="knapp knapp-ram" onClick={rensa} disabled={!antal}>{t("butik.rensa")}</button>
          <button type="button" className="knapp" onClick={() => sattPanel(false)}>{t("butik.visa", { antal: visa.length })}</button>
        </div>
      </Ruta>
    </div>
  );
}

const Grupp = ({ rubrik, children }: { rubrik: string; children: React.ReactNode }) => (
  <fieldset><legend>{rubrik}</legend><div>{children}</div></fieldset>
);
const Val = ({ pa, gor, children }: { pa: boolean; gor: () => void; children: React.ReactNode }) => (
  <button type="button" className={css.val} aria-pressed={pa} onClick={gor}>{children}</button>
);
