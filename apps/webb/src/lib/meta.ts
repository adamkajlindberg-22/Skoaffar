import type { Metadata } from "next";
import type { Locale } from "next-intl";
import { getPathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

type Href = Parameters<typeof getPathname>[0]["href"];

/** Titel, beskrivning och samma sida på det andra språket. */
export function sidmeta(title: string, description: string | undefined, href: Href, bild?: string): Metadata {
  const adress = (locale: Locale) => getPathname({ locale, href });
  return {
    title,
    description,
    alternates: { languages: { ...Object.fromEntries(routing.locales.map((l) => [l, adress(l)])), "x-default": adress("sv") } },
    openGraph: { title, description, ...(bild ? { images: [bild] } : {}) },
  };
}
