import type { MetadataRoute } from "next";
import { getPathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { guidenamn } from "@/innehall";
import { allaSkor } from "@/lib/butik";

export const revalidate = 3600;
type Href = Parameters<typeof getPathname>[0]["href"];
const privata = new Set(["/konto", "/varukorg", "/tack"]);

/** Alla sidor på båda språken. Exempelskor tas aldrig med. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (process.env.KARDUA_OPPEN !== "1") return [];
  const bas = process.env.KARDUA_ADRESS ?? "";
  const skor = (await allaSkor("sv")).filter((s) => !s.exempel);
  const sidor = Object.keys(routing.pathnames).filter((v) => !v.includes("[") && !privata.has(v)) as Href[];
  const alla: Href[] = [
    ...sidor,
    ...guidenamn.map((guide): Href => ({ pathname: "/guider/[guide]", params: { guide } })),
    ...[...new Set(skor.map((s) => s.kategori))].map((kategori): Href => ({ pathname: "/skor/[kategori]", params: { kategori } })),
    ...skor.map((s): Href => ({ pathname: "/skor/[kategori]/[sko]", params: { kategori: s.kategori, sko: s.handle } })),
  ];
  /* Varje språk har en egen rad, och båda raderna pekar på varandra. */
  return alla.flatMap((href) => {
    const languages = Object.fromEntries(routing.locales.map((locale) => [locale, `${bas}${getPathname({ locale, href })}`]));
    return routing.locales.map((l) => ({ url: languages[l]!, alternates: { languages } }));
  });
}
