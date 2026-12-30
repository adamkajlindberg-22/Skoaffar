import { texter } from "@kardua/texter";
import { NextIntlClientProvider } from "next-intl";
import { cloneElement, isValidElement, startTransition, useLayoutEffect, type ComponentType, type ReactElement, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import "@/app/globals.css";
import "./visning.css";
import type { Sprakkod, Vag } from "@/i18n/routing";
import { Korglada } from "@/komponenter/Korglada";
import { Sidfot } from "@/komponenter/Sidfot";
import { Skal } from "@/komponenter/Skal";
import { Sokruta } from "@/komponenter/Sokruta";
import { Synk } from "@/komponenter/Synk";
import { laddaOm } from "@/lib/nodtext";
import * as Start from "@/app/[locale]/page";
import { Finnsinte } from "./next-navigation";
import { getTranslations, setRequestLocale } from "./next-intl-server";
import { startaServern } from "./server";
import { lasNamn, lyssna, Plats, type Lage } from "./vag";

type Params = { params: Promise<Record<string, string>> };
interface Modul { default: (p: Params) => Promise<ReactNode>; generateMetadata?: (p: Params) => Promise<{ title?: unknown }> }
const som = (m: Promise<unknown>) => m as Promise<Modul>;

const sidor: Record<Vag, () => Promise<Modul>> = {
  "/": async () => Start as unknown as Modul,
  "/skor": () => som(import("@/app/[locale]/skor/page")),
  "/skor/[kategori]": () => som(import("@/app/[locale]/skor/[kategori]/page")),
  "/skor/[kategori]/[sko]": () => som(import("@/app/[locale]/skor/[kategori]/[sko]/page")),
  "/verktyg": () => som(import("@/app/[locale]/verktyg/page")),
  "/skorontgen": () => som(import("@/app/[locale]/skorontgen/page")),
  "/fotpasset": () => som(import("@/app/[locale]/fotpasset/page")),
  "/studion": () => som(import("@/app/[locale]/studion/page")),
  "/skovard": () => som(import("@/app/[locale]/skovard/page")),
  "/provrundan": () => som(import("@/app/[locale]/provrundan/page")),
  "/hjalp-mig-valja": () => som(import("@/app/[locale]/hjalp-mig-valja/page")),
  "/matcha": () => som(import("@/app/[locale]/matcha/page")),
  "/snorningen": () => som(import("@/app/[locale]/snorningen/page")),
  "/packa": () => som(import("@/app/[locale]/packa/page")),
  "/fraga": () => som(import("@/app/[locale]/fraga/page")),
  "/svep": () => som(import("@/app/[locale]/svep/page")),
  "/jamfor": () => som(import("@/app/[locale]/jamfor/page")),
  "/skohyllan": () => som(import("@/app/[locale]/skohyllan/page")),
  "/dagens-skor": () => som(import("@/app/[locale]/dagens-skor/page")),
  "/varukorg": () => som(import("@/app/[locale]/varukorg/page")),
  "/tack": () => som(import("@/app/[locale]/tack/page")),
  "/konto": () => som(import("@/app/[locale]/konto/page")),
  "/guider": () => som(import("@/app/[locale]/guider/page")),
  "/guider/[guide]": () => som(import("@/app/[locale]/guider/[guide]/page")),
  "/angra": () => som(import("@/app/[locale]/angra/page")),
  "/reklamation": () => som(import("@/app/[locale]/reklamation/page")),
  "/kundservice": () => som(import("@/app/[locale]/kundservice/page")),
  "/frakt-och-retur": () => som(import("@/app/[locale]/frakt-och-retur/page")),
  "/kopvillkor": () => som(import("@/app/[locale]/kopvillkor/page")),
  "/integritet": () => som(import("@/app/[locale]/integritet/page")),
  "/kakor": () => som(import("@/app/[locale]/kakor/page")),
  "/tillganglighet": () => som(import("@/app/[locale]/tillganglighet/page")),
  "/om-oss": () => som(import("@/app/[locale]/om-oss/page")),
};
const borta = () => som(import("@/app/[locale]/not-found"));

/** Räknar fram de delar som annars räknas på servern, så att resten kan ritas direkt i webbläsaren. */
async function losUpp(n: ReactNode): Promise<ReactNode> {
  if (Array.isArray(n)) return Promise.all(n.map(losUpp));
  if (!isValidElement(n)) return n;
  const { type, props } = n as ReactElement<Record<string, unknown>>;
  if (typeof type === "function" && type.constructor.name === "AsyncFunction") return losUpp(await (type as unknown as (p: unknown) => Promise<ReactNode>)(props));
  const nya = await Promise.all(Object.entries(props).map(async ([k, v]) => [k, Array.isArray(v) || isValidElement(v) ? await losUpp(v as ReactNode) : v] as const));
  const { children, ...rest } = Object.fromEntries(nya);
  return children === undefined ? cloneElement(n, rest) : cloneElement(n, rest, ...(Array.isArray(props.children) ? (children as ReactNode[]) : [children as ReactNode]));
}

const rot = createRoot(document.getElementById("kardua")!);
const fot = new Map<Sprakkod, ReactNode>();
let visad: { lage: Lage; sida: ReactNode } | null = null;
let tur = 0;

/** Skrollar och flyttar fokus i samma ögonblick som sidan byts. Då ser webbläsaren rätt start och mål när bilden följer med. */
function Landa({ gor }: { gor: () => void }) {
  useLayoutEffect(gor, [gor]);
  return null;
}

let landa = () => {};
function rita() {
  const { lage, sida } = visad!;
  const Skip = () => <a href="#innehall" className="knapp hoppa">{texter[lage.sprak].gemensamt.hoppa}</a>;
  rot.render(
    <NextIntlClientProvider locale={lage.sprak} messages={texter[lage.sprak] as never} timeZone="Europe/Stockholm">
      <Plats value={lage}>
        <Skip />
        <Skal />
        <main id="innehall" tabIndex={-1} key={lage.namn}>{sida}</main>
        {fot.get(lage.sprak)}
        <Korglada />
        <Sokruta />
        <Synk />
        <Landa gor={landa} />
      </Plats>
    </NextIntlClientProvider>,
  );
}

startaServern();
lyssna(async ({ namn, fraga, y }) => {
  if (visad?.lage.namn === namn) {
    if (visad.lage.fraga !== fraga) { visad = { ...visad, lage: { ...visad.lage, fraga } }; rita(); }
    if (y !== null) scrollTo(0, y);
    return;
  }
  const min = ++tur;
  const stalle = lasNamn(namn);
  const sprak = stalle?.sprak ?? visad?.lage.sprak ?? "sv";
  const p: Params = { params: Promise.resolve({ locale: sprak, ...stalle?.params }) };
  setRequestLocale(sprak);
  let sida: ReactNode;
  let titel: unknown;
  try {
    if (!stalle) throw new Finnsinte();
    const modul = await sidor[stalle.vag]();
    sida = await losUpp(await modul.default(p));
    titel = (await modul.generateMetadata?.(p))?.title;
  } catch (e) {
    if (laddaOm(e)) return;
    if (!(e instanceof Finnsinte)) console.error(e);
    sida = await losUpp(await (await borta()).default(p));
  }
  if (!fot.has(sprak)) fot.set(sprak, await losUpp(await (Sidfot as unknown as () => Promise<ReactNode>)()));
  const t = (await getTranslations({ locale: sprak, namespace: "meta" })) as unknown as (k: string) => string;
  if (min !== tur) return;
  const forsta = !visad;
  visad = { lage: { sprak, vag: stalle?.vag ?? ("/borta" as Vag), params: stalle?.params ?? { rest: "borta" }, namn, fraga }, sida };
  document.documentElement.lang = sprak;
  document.title = typeof titel === "string" ? t("mall").replace("%s", titel) : t("titel");
  landa = () => {
    if (y !== null) scrollTo(0, y);
    if (!forsta) document.getElementById("innehall")?.focus({ preventScroll: true });
  };
  startTransition(rita);
});
