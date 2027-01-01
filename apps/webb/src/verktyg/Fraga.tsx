"use client";

import { storlekFor } from "@kardua/passform";
import { deBasta, finnPlagg, fotIText, iLager, samtala, tolkaSamtal, type Arende, type Skal, type Sko } from "@kardua/shopify";
import { useLocale, useTranslations } from "next-intl";
import { useAdress } from "@/lib/adress";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { useBristtext } from "@/komponenter/brist";
import { Skokort } from "@/komponenter/Skokort";
import { Tradning } from "@/komponenter/Snore";
import { skrivTal, visaPris } from "@/lib/form";
import { useTidigText } from "@/lib/tidigt";
import { useFotoval } from "@/lib/fotoval";
import { skapaForrad, useForrad } from "@/lib/lager";
import type { Skorna } from "@/lib/katalog";
import { useOppet } from "@/lib/oppet";
import { forEgnaSkor } from "@/lib/verktygsok";
import type { Rad } from "@/lib/rad";
import { medSkor } from "./medSkor";
import { synligt } from "@/lib/synligt";
import css from "./Fraga.module.css";

/** Vart de praktiska frågorna leder. Den första vägen är den som löser saken. */
const vagar = {
  order: ["konto", "kundservice"], leverans: ["frakt", "konto"], frakt: ["frakt"], land: ["frakt"], retur: ["frakt", "provrundan"], byte: ["provrundan", "frakt"], angra: ["angra"],
  betalning: ["villkor"], reklamation: ["reklamation", "kundservice"], present: ["fotpasset", "frakt"], storlek: ["fotpasset"], flytta: ["uppgifter"], uppgifter: ["uppgifter"], kontakt: ["kundservice"], damherr: ["fotpasset", "skor"], hej: [], tack: [],
} as const satisfies Record<Arende, readonly (keyof typeof sidor)[]>;
const sidor = { konto: "/konto", kundservice: "/kundservice", frakt: "/frakt-och-retur", angra: "/angra", villkor: "/kopvillkor", reklamation: "/reklamation", provrundan: "/provrundan", fotpasset: "/fotpasset", uppgifter: "/konto", skor: "/skor" } as const;
/** Det nästa fråga bygger vidare på. En fråga utan svar glöms, annars blir nästa också tom. */
const minnsAv = (turer: Tur[]) => turer.slice(Math.max(0, turer.findLastIndex((x) => x.ny))).filter((x) => x.rad?.typ === "skor" && x.rad.skor.length > 0 && x.text).map((x) => x.text).slice(-4);
interface Tur { id: number; text: string; rad: Rad | null; fel: "nat" | "stangd" | "bild" | "tak" | null; /** Ett nytt ämne: det som sades före räknas inte. */ ny?: boolean }
const vantar = (x: Tur) => !x.rad && !x.fel;

/* Samtalet ligger kvar under besöket, så att man kan titta på en sko och komma tillbaka. Foton sparas aldrig, de finns bara i minnet. */
interface Samtal { turer: Tur[]; /** Frågan ur adressen som redan är ställd. */ stalld: string }
const samtalet = skapaForrad<Samtal>("fraga.v1", { turer: [], stalld: "" }, true, [], (s) => ({ ...s, turer: s.turer.filter((x) => typeof x.id === "number" && typeof x.text === "string").slice(-20) }));
const foton = new Map<number, string>();
const pagar = new Set<number>();
const svarat = (id: number, vad: Partial<Tur>) => samtalet.skriv((s) => ({ ...s, turer: s.turer.map((x) => (x.id === id ? { ...x, ...vad } : x)) }));

/** Hämtar svaret. Går man till en annan sida under tiden står det där när man kommer tillbaka. */
async function hamtaSvar(id: number, text: string, tidigare: string[], sprak: string) {
  pagar.add(id);
  svarat(id, { rad: null, fel: null });
  const form = new FormData();
  form.set("text", text);
  form.set("sprak", sprak);
  for (const x of tidigare) form.append("tidigare", x);
  let vad: Partial<Tur> = { fel: "nat" };
  try {
    const foto = foton.get(id);
    if (foto) form.set("foto", await (await fetch(foto)).blob(), "foto.jpg");
    const svar = await fetch("/api/fraga", { method: "POST", body: form, signal: AbortSignal.timeout(60_000) });
    const kropp = (await svar.json()) as Rad & { fel?: string };
    if (svar.ok) vad = { rad: kropp };
    else if (kropp.fel === "stangd" || kropp.fel === "bild" || kropp.fel === "tak") vad = { fel: kropp.fel };
  } catch { /* vad är redan "nat" */ }
  pagar.delete(id);
  svarat(id, vad);
}

/** Fråga. Kunden beskriver med egna ord och får högst tre skor, med en mening om varför. children är fotot bakom. */
export const Fraga = medSkor(Samtalet);

function Samtalet({ skor, hela, fel: hamtfel, children }: Skorna & { children: ReactNode }) {
  const t = useTranslations("fraga");
  const alla = useTranslations();
  const start = useAdress().get("q");
  const { turer, stalld } = useForrad(samtalet);
  const arbetar = turer.some(vantar);
  const sista = useRef<HTMLElement>(null);
  const nyss = useRef(false);
  const sprak = useLocale() as "sv" | "en";
  const oppet = useOppet();

  const fraga = (text: string, foto: string | null, ny = false) => {
    if (arbetar || (!text.trim() && !foto)) return false;
    const id = Date.now();
    if (foto) foton.set(id, foto);
    nyss.current = true;
    samtalet.skriv((s) => ({ ...s, turer: [...s.turer, { id, text: text.trim(), rad: null, fel: null, ny }] }));
    void hamtaSvar(id, text.trim(), ny ? [] : minnsAv(turer), sprak);
    return true;
  };
  const igen = (x: Tur) => void hamtaSvar(x.id, x.text, x.ny ? [] : minnsAv(turer.slice(0, turer.indexOf(x))), sprak);
  /* Laddades sidan om mitt i ett svar kommer det aldrig. Då går det att fråga igen. */
  useEffect(() => { for (const x of samtalet.las().turer) if (vantar(x) && !pagar.has(x.id)) svarat(x.id, { fel: "nat" }); }, []);
  /* Kommer man från sökrutan är frågan redan skriven. Den ställs en gång, även om man går till en sko och tillbaka. */
  useEffect(() => {
    if (!start || arbetar || samtalet.las().stalld === start) return;
    samtalet.skriv((s) => ({ ...s, stalld: start }));
    fraga(start.slice(0, 500), null, true);
  }, [start, arbetar, stalld]); // eslint-disable-line react-hooks/exhaustive-deps
  /* Bara när man nyss frågade. Kommer man tillbaka till samtalet ska sidan stå där den stod. */
  useEffect(() => { if (!nyss.current) return; nyss.current = false; sista.current?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }, [turer.length]);

  /* Samtalet töms, och markören går tillbaka till fältet på väggen. */
  const borjaOm = () => {
    foton.clear();
    if (location.search) history.replaceState(null, "", location.pathname);
    samtalet.skriv({ turer: [], stalld: "" });
    scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    document.getElementById(`f-${t("etikett")}`)?.focus({ preventScroll: true });
  };

  const exempel = [t("exempel1"), t("exempel2"), t("exempel3")];
  return (
    <>
      <section className={css.disk} data-miljo="ljus">
        <div className={css.bild}>{children}</div>
        <div className={`innehall ${css.vagg}`}>
          <h1 className="hero-rubrik">{t("rubrik")}</h1>
          <Skriv etikett={t("etikett")} platshallare={t("platshallare")} knapp={t("knapp")} arbetar={arbetar} skicka={fraga} />
          {turer.length === 0 && <ul className={css.exempel}>{exempel.map((e) => <li key={e}><button type="button" onClick={() => fraga(e, null)}>{e}</button></li>)}</ul>}
          {turer.length === 0 && <Link href="/hjalp-mig-valja" className="textknapp">{t("guide")}</Link>}
          {turer.length > 0 && !arbetar && <button type="button" className="textknapp" onClick={() => sista.current?.scrollIntoView({ block: "start" })}>{t("tillSamtalet")}</button>}
        </div>
      </section>
      <div className={`innehall ${css.samtal}`} aria-live="polite">
        {turer.map((x, i) => (
          <article key={x.id} ref={i === turer.length - 1 ? sista : undefined} className={css.tur}>
            <div className={css.du}>
              {/* eslint-disable-next-line @next/next/no-img-element -- fotot finns bara i den här webbläsaren */}
              {foton.has(x.id) && <img src={foton.get(x.id)} alt={t("dittFoto")} />}
              <h2 className="mellan">{x.text || t("baraFoto")}</h2>
            </div>
            {x.rad && (hela || hamtfel || x.rad.skor.every((r) => skor.some((s) => s.handle === r.handle))) ? <>{x.rad.typ !== "arende" && <Egna text={x.text} />}<Svar rad={x.rad} skor={skor} text={x.text} /></> : x.fel ? <p className="fel" role="alert">{t(`fel.${x.fel}`)}{x.fel === "nat" && (x.text || foton.has(x.id)) && <> <button type="button" className="textknapp" onClick={() => igen(x)}>{alla("gemensamt.forsokIgen")}</button></>}</p> : <Tradning text={t("letar")} />}
          </article>
        ))}
        {turer.length > 0 && !arbetar && (hela || hamtfel) && (
          <div className={css.mer}>
            <Snabbval turer={turer} skor={skor} fraga={(x) => fraga(x, null)} />
            <Skriv etikett={t("merEtikett")} platshallare={t("merExempel")} knapp={t("knapp")} arbetar={arbetar} skicka={fraga} />
            <button type="button" className={`textknapp ${css.borjaom}`} onClick={borjaOm}>{t("borjaOm")}</button>
          </div>
        )}
        <p className={css.manniska}>{oppet && t(oppet.ai ? "ai" : "sok")} <Link href="/kundservice">{t("manniska")}</Link></p>
      </div>
    </>
  );
}

/** Den som skriver att hälen glider har redan skor. Då pekar vi på verktyget innan vi föreslår nya. */
function Egna({ text }: { text: string }) {
  const t = useTranslations("sokning");
  const f = useTranslations("fraga");
  const hittade = forEgnaSkor(text, (n) => `${t(`verktygsnamn.${n}`)} ${t(`verktygsord.${n}`)}`);
  if (!hittade.length) return null;
  return <p className="ingress">{f("egna")} {hittade.map(([n, vag], i) => <span key={n}>{i > 0 && ", "}<Link href={vag}>{t(`verktygsnamn.${n}`)}</Link></span>)}</p>;
}

/** Följdfrågor med ett tryck. Bara sådana som ger minst en sko i lager visas. */
function Snabbval({ turer, skor, fraga }: { turer: Tur[]; skor: Sko[]; fraga: (text: string) => void }) {
  const t = useTranslations("fraga");
  const alla = useTranslations();
  const sprak = useLocale() as "sv" | "en";
  const sista = turer.at(-1);
  const bast = skor.find((s) => s.handle === sista?.rad?.skor[0]?.handle);
  if (sista?.rad?.typ !== "skor" || !bast) return null;
  const sagt = minnsAv(turer);
  const nu = tolkaSamtal(sagt);
  const finns = skor.filter(iLager);
  const visade = new Set(sista.rad.skor.map((s) => s.handle));
  const farger = [...new Set(finns.filter((s) => s.kategori === bast.kategori && s.farg !== bast.farg).flatMap((s) => s.farg ?? []))].filter((f) => !nu.farg.includes(f)).slice(0, 2);
  const val = [
    ...farger.map((f) => t("snabb.farg", { farg: alla(`sokning.brist.farger.${f}`) })),
    t("snabb.billigare", { pris: visaPris(bast.pris, sprak) }),
    ...(nu.vader.includes("regn") ? [] : [t("snabb.regn")]),
    ...(nu.fint ? [] : [t("snabb.fint")]),
    ...(nu.maxKlack === null && bast.klackMm !== null && bast.klackMm > 30 ? [t("snabb.platt")] : []),
  ].filter((x) => { const s = samtala(finns, [...sagt, x]); const nya = deBasta(s.traffar); return !s.brist && nya.length > 0 && (nya.length !== visade.size || nya.some((n) => !visade.has(n.sko.handle))); }).slice(0, 4);
  if (!val.length) return null;
  return <div className={css.snabb} role="group" aria-label={t("vidare")}>{val.map((x) => <button key={x} type="button" onClick={() => fraga(x)}>{x}</button>)}</div>;
}

function Skriv({ etikett, platshallare, knapp, arbetar, skicka }: { etikett: string; platshallare: string; knapp: string; arbetar: boolean; skicka: (text: string, foto: string | null) => boolean }) {
  const t = useTranslations("fraga");
  const [text, sattText] = useState("");
  const [foto, sattFoto] = useState<string | null>(null);
  const [fel, sattFel] = useState(false);
  const kanFota = useOppet()?.ai;
  const falt = useRef<HTMLTextAreaElement>(null);
  const fotoval = useFotoval();
  const skickar = useRef(false);
  useTidigText(falt, sattText);
  /* Hämtas ett svar just nu skickas inget, och då får texten ligga kvar. */
  const gor = async () => {
    if (skickar.current) return;
    skickar.current = true;
    const fotot = await fotoval.invanta(foto);
    skickar.current = false;
    if (fotot !== undefined && skicka(text, fotot)) { sattText(""); sattFoto(null); }
  };
  return (
    <form className={css.form} onSubmit={(e) => { e.preventDefault(); void gor(); }}>
      <label className="dold" htmlFor={`f-${etikett}`}>{etikett}</label>
      <textarea ref={falt} id={`f-${etikett}`} rows={2} maxLength={500} placeholder={platshallare} value={text} onChange={(e) => sattText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void gor(); } }} />
      <div className={css.knappar}>
        {kanFota ? <label className={css.fota}>
          {/* eslint-disable-next-line @next/next/no-img-element -- fotot finns bara i den här webbläsaren */}
          {foto && <img src={foto} alt="" />}
          <span className="textknapp">{t(foto ? "bytFoto" : "fota")}</span>
          <input type="file" accept="image/*" className="dold" onChange={async (e) => {
            const fil = e.target.files?.[0];
            e.target.value = "";
            if (!fil) return;
            try { const klart = await fotoval.gorKlart(fil, 1200); if (klart) { sattFoto(klart); sattFel(false); } } catch { sattFel(true); }
          }} />
        </label> : <span />}
        <button type="submit" className="knapp" disabled={arbetar || (!text.trim() && !foto)}>{knapp}</button>
      </div>
      {fel && <p ref={synligt} className="fel" role="alert">{t("fel.bild")}</p>}
    </form>
  );
}

function Svar({ rad, skor, text }: { rad: Rad; skor: Sko[]; text: string }) {
  const t = useTranslations("fraga");
  const alla = useTranslations();
  const sprak = useLocale() as "sv" | "en";
  const bristtext = useBristtext(skor);
  /* Dam och herr är redan besvarat ovanför. */
  const brist = rad.brist?.typ === "damherr" ? null : rad.brist;
  if (rad.typ === "vard") return <div className={css.text}><p className="ingress">{t("vard")}</p><p>{t("vardMer")}</p></div>;
  if (rad.typ === "manniska") return <div className={css.text}><p className="ingress">{rad.svar ?? t("order")}</p><p><Link href="/kundservice" className="knapp">{t("tillKundservice")}</Link></p></div>;
  if (rad.typ === "arende" && rad.arende) return <Praktiskt arende={rad.arende} text={text} />;
  const plagg = finnPlagg(text)?.plagg;
  const traffar = rad.skor.flatMap((r) => { const sko = skor.find((s) => s.handle === r.handle); return sko ? [{ ...r, sko }] : []; });
  const skriv = (s: Skal): string => {
    switch (s.typ) {
      case "farg": return alla(`farg.${s.varde}`);
      case "underlag": return t("skal.underlag", { pa: alla(`underlag.${s.varde}`).toLowerCase() });
      case "vader": return t("skal.vader", { i: alla(`vader.${s.varde}`).toLowerCase() });
      case "last": return t(`skal.last_${s.varde}`);
      case "klack": return t("skal.klack", { mm: s.varde });
      case "fint": return t("skal.fint");
      case "snorlos": return t("skal.snorlos");
      case "utanLader": return t("skal.utanLader");
      case "plagg": return t("skal.plagg", { plagg: alla(`matcha.plagg.${s.varde}`).toLowerCase() });
      case "pris": return visaPris({ belopp: s.varde, valuta: "SEK" }, sprak);
      default: return "";
    }
  };
  return (
    <>
      {rad.arende && <Praktiskt arende={rad.arende} text={text} />}
      <p className="ingress">{rad.svar ?? (brist && brist.typ !== "last" ? bristtext(brist) : rad.oklar ? t("oklar") : t(traffar.length ? "utanAi" : "inga", { antal: traffar.length }))}</p>
      {rad.brist?.typ === "last" && <p>{bristtext(rad.brist)}</p>}
      {rad.brist?.typ === "sort" && !traffar.length && <p><Link href="/skor" className="knapp knapp-ram">{alla("sokning.allaSkor")}</Link></p>}
      {traffar.length > 0 && (
        <ol className={css.skor} data-antal={traffar.length}>
          {traffar.map(({ sko, varfor, skal }, i) => (
            <li key={sko.handle}>
              <Skokort sko={sko} sizes={i ? "(min-width: 641px) 30vw, 46vw" : "(min-width: 641px) 30vw, 92vw"} />
              <p>{varfor ?? (skal.filter((s) => s.typ !== "pris").slice(0, 3).map(skriv).filter(Boolean).map((s) => `${s[0]!.toUpperCase()}${s.slice(1)}.`).join(" ") || `${sko.rubrik[sprak].replace(/\.$/, "")}.`)}</p>
            </li>
          ))}
        </ol>
      )}
      {traffar.length > 0 && plagg && <p><Link href={{ pathname: "/matcha", query: { farg: plagg } }} className="knapp knapp-ram">{t("matcha", { plagg: alla(`matcha.plagg.${plagg}`).toLowerCase() })}</Link></p>}
      {rad.ai && <p className="liten tyst">{t("kallaAi")}</p>}
    </>
  );
}

/** Ett kort svar på en praktisk fråga, och vägen dit den löses. */
function Praktiskt({ arende, text }: { arende: Arende; text: string }) {
  const t = useTranslations("fraga");
  const sprak = useLocale();
  /* Har kunden redan skrivit måttet ska svaret vara en storlek, inte en uppmaning att mäta. */
  const mm = arende === "storlek" ? fotIText(text) : null;
  const eu = (typ: "sneaker" | "kanga") => skrivTal(storlekFor(mm!, typ) ?? 0, sprak);
  return (
    <div className={css.text}>
      <p className="ingress">{mm ? t("fotmatt", { mm, sneaker: eu("sneaker"), kanga: eu("kanga"), lika: eu("sneaker") === eu("kanga") ? "ja" : "nej" }) : t(`arende.${arende}`)}</p>
      <p className={css.vagar}>{vagar[arende].map((v, i) => <Link key={v} href={sidor[v]} className={i ? "textknapp" : "knapp knapp-ram"}>{t(`vag.${v}`)}</Link>)}</p>
    </div>
  );
}
