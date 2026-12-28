import type { Kategori } from "@kardua/shopify";
import type { Metadata } from "next";
import type { Locale } from "next-intl";
import { getPathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

type Href = Parameters<typeof getPathname>[0]["href"];

/**
 * Bilden i ett delat meddelande. Appar hoppar över tunga bilder och alla kan inte läsa WebP, så våra egna foton har en JPG var i public/delning.
 * Riktiga skor ligger hos Shopify, som gör om formatet själv.
 */
export function delbild(bild?: string): string {
  const egen = bild?.match(/^\/bilder\/([\w-]+)\.webp$/);
  if (egen) return `/delning/${egen[1]}.jpg`;
  if (!bild || !/^https:\/\/cdn\.shopify\.com\//.test(bild)) return bild ?? "/delning.jpg";
  const u = new URL(bild);
  for (const [k, v] of [["width", "1200"], ["height", "630"], ["crop", "center"], ["format", "pjpg"]]) u.searchParams.set(k!, v!);
  return u.href;
}

/** Titel, beskrivning och samma sida på det andra språket. */
export function sidmeta(title: string, description: string | undefined, href: Href, bild?: string): Metadata {
  const adress = (locale: Locale) => getPathname({ locale, href });
  return {
    title,
    description,
    alternates: { languages: { ...Object.fromEntries(routing.locales.map((l) => [l, adress(l)])), "x-default": adress("sv") } },
    /* Next byter ut hela blocket från layouten, så allt måste stå med här. */
    openGraph: { siteName: "Kardua", type: "website", title, description, images: [{ url: delbild(bild), width: 1200, height: 630 }] },
  };
}

/** Skon som visas när någon delar en hel sort. */
export const delas: Record<Kategori, string> = Object.fromEntries(Object.entries({
  sneakers: "omvag-par", stovlar: "alle", kangor: "backe-par", loafers: "foaje", finskor: "mote", ballerinor: "torg-par", pumps: "premiar", lopskor: "varv", sandaler: "brygga", tofflor: "sondag",
} satisfies Record<Kategori, string>).map(([k, v]) => [k, `/bilder/${v}.webp`])) as Record<Kategori, string>;
