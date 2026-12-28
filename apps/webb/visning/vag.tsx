import { useLocale } from "next-intl";
import { createContext, use, type ComponentProps } from "react";
import { routing, type Sprakkod, type Vag } from "@/i18n/routing";

/**
 * Navigeringen i visningen. Där finns ingen server, så varje sida är ett ord efter # i adressen: #skor-sneakers-omvag.
 * Det som annars står efter frågetecknet ligger i historiken i stället.
 */
export interface Stalle { sprak: Sprakkod; vag: Vag; params: Record<string, string> }
export interface Lage extends Stalle { namn: string; fraga: string }
type Fraga = Record<string, string | number | undefined>;
type Href = string | { pathname: string; params?: Record<string, string>; query?: Fraga };

const vagar = Object.keys(routing.pathnames) as Vag[];
const mall = (vag: Vag, sprak: Sprakkod) => (sprak === "sv" ? vag : ((routing.pathnames[vag] as { en?: string }).en ?? vag));
const ihop = (sprak: Sprakkod, ord: string) => [sprak === "sv" ? "" : sprak, ord.split("/").filter(Boolean).join("-")].filter(Boolean).join("-") || "start";

export const namnPa = ({ sprak, vag, params }: Stalle) => ihop(sprak, mall(vag, sprak).replace(/\[(\w+)\]/g, (_, n: string) => params[n] ?? ""));

/* Sidor utan egna delar går först, så att #skor-sneakers aldrig tas för något annat. */
const kanda = routing.locales.flatMap((sprak) => vagar.map((vag) => {
  const delar = [...mall(vag, sprak).matchAll(/\[(\w+)\]/g)].map((m) => m[1]!);
  const monster = ihop(sprak, mall(vag, sprak).replace(/\[(\w+)\]/g, (_, n: string) => (n === "kategori" ? "([a-z0-9]+)" : "([a-z0-9-]+)")));
  return { sprak, vag, delar, monster: new RegExp(`^${monster}$`) };
})).sort((a, b) => a.delar.length - b.delar.length);

export function lasNamn(namn: string): Stalle | null {
  if (!namn) return { sprak: "sv", vag: "/", params: {} };
  for (const { sprak, vag, delar, monster } of kanda) {
    const m = monster.exec(namn);
    if (m) return { sprak, vag, params: Object.fromEntries(delar.map((d, i) => [d, m[i + 1]!])) };
  }
  return null;
}

function tolka(href: Href, sprak: Sprakkod): { namn: string; fraga: string } {
  const { pathname, params = {}, query = {} } = typeof href === "string" ? { pathname: href } : href;
  const fraga = new URLSearchParams(Object.entries(query).flatMap(([k, v]) => (v === undefined ? [] : [[k, String(v)]]))).toString();
  return { namn: namnPa({ sprak, vag: pathname as Vag, params }), fraga };
}

/** Hela adressen, så att länken fungerar även i en ny flik eller på en annan enhet. */
const adress = (href: Href, sprak: Sprakkod) => { const { namn, fraga } = tolka(href, sprak); return `#${namn}${fraga ? `?${fraga}` : ""}`; };

const skroll = new Map<string, number>();
let nyckel = "";
let lyssnare: (byt: { namn: string; fraga: string; y: number | null }) => void = () => {};

const tillstand = () => (history.state ?? {}) as { fraga?: string; nyckel?: string };
const nyNyckel = () => Math.random().toString(36).slice(2);
/** Läser adressen och visar rätt sida. Med y = null står sidan kvar där den är. */
function las(y: number | null) {
  const t = tillstand();
  if (!t.nyckel) history.replaceState({ ...t, nyckel: nyNyckel() }, "");
  nyckel = tillstand().nyckel!;
  /* En delad länk har mer efter namnet: #fotpasset?v=264. */
  const [namn, ...resten] = location.hash.slice(1).split("?");
  lyssnare({ namn: namn!, fraga: tillstand().fraga ?? resten.join("?"), y });
}

let sjalv = false;
function ga(href: Href, sprak: Sprakkod, { ersatt = false, skrolla = true } = {}) {
  const { namn, fraga } = tolka(href, sprak);
  sjalv = true;
  if (ersatt || location.hash === `#${namn}`) history[ersatt ? "replaceState" : "pushState"](null, "", `#${namn}`);
  else location.hash = namn;
  history.replaceState({ fraga, nyckel: nyNyckel() }, "");
  sjalv = false;
  las(skrolla ? 0 : null);
}

/** Byter det som står efter frågetecknet utan att sidan laddas om. */
export function skrivFraga(fraga: string) {
  history.replaceState({ ...tillstand(), fraga }, "");
  las(null);
}

/** Samma sak, men som ett eget steg i historiken. */
export function skrivSteg(fraga: string) {
  history.pushState({ fraga, nyckel: nyNyckel() }, "");
  las(null);
}

export function lyssna(f: typeof lyssnare) {
  lyssnare = f;
  history.scrollRestoration = "manual";
  addEventListener("scroll", () => { if (nyckel) skroll.set(nyckel, scrollY); }, { passive: true });
  const byt = () => { if (!sjalv && tillstand().nyckel !== nyckel) las(skroll.get(tillstand().nyckel ?? "") ?? 0); };
  addEventListener("popstate", byt);
  addEventListener("hashchange", byt);
  /* Länkar inom sidan skrollar bara. De får inte byta sida. */
  document.addEventListener("click", (e) => {
    const a = (e.target as Element).closest?.<HTMLAnchorElement>('a[href^="#"]:not([data-vag])');
    const mal = a && document.getElementById(a.hash.slice(1));
    if (!mal) return;
    e.preventDefault();
    mal.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    if (mal.tabIndex < 0 && !mal.hasAttribute("tabindex")) mal.tabIndex = -1;
    mal.focus({ preventScroll: true });
  });
  las(0);
}

export const Plats = createContext<Lage>({ sprak: "sv", vag: "/", params: {}, namn: "", fraga: "" });

type Lankprops = Omit<ComponentProps<"a">, "href"> & { href: Href; locale?: Sprakkod; replace?: boolean; scroll?: boolean; prefetch?: boolean | null };
export function Link({ href, locale, replace, scroll, prefetch: _, onClick, target, ...rest }: Lankprops) {
  const sprak = useLocale();
  const till = locale ?? sprak;
  return (
    <a
      {...rest}
      target={target}
      data-vag=""
      href={adress(href, till)}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || target) return;
        e.preventDefault();
        ga(href, till, { ersatt: replace, skrolla: scroll });
      }}
    />
  );
}

export const usePathname = () => use(Plats).vag;
export const getPathname = ({ locale, href }: { locale: Sprakkod; href: Href }) => adress(href, locale);
export function useRouter() {
  const sprak = useLocale();
  return {
    push: (href: Href, val?: { locale?: Sprakkod }) => ga(href, val?.locale ?? sprak),
    replace: (href: Href, val?: { locale?: Sprakkod }) => ga(href, val?.locale ?? sprak, { ersatt: true }),
    back: () => history.back(),
    prefetch: () => {},
  };
}
