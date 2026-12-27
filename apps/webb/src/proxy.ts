import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing, type Sprakkod } from "./i18n/routing";

const sprak = createMiddleware(routing);

/* Alla adresser som finns, på respektive språk. [namn] står för en del av adressen. */
const adresser = Object.fromEntries(routing.locales.map((l) => [l, Object.entries(routing.pathnames).map(([vag, andra]) => {
  const mall = typeof andra === "string" ? andra : (andra as Partial<Record<Sprakkod, string>>)[l] ?? vag;
  return new RegExp(`^${mall === "/" ? "" : mall.replace(/\[[^\]]+\]/g, "[^/]+")}/?$`);
})])) as Record<Sprakkod, RegExp[]>;

/** Väljer språk, och svarar 404 direkt på adresser som inte finns. */
export default function proxy(req: NextRequest) {
  const [, l, ...rest] = req.nextUrl.pathname.split("/");
  const locale = routing.locales.find((x) => x === l);
  if (locale) {
    const vag = rest.length ? `/${rest.join("/")}` : "";
    /* En svensk adress under /en skickas vidare av next-intl, så båda språkens adresser räknas som kända. */
    if (!routing.locales.some((x) => adresser[x].some((r) => r.test(vag)))) return NextResponse.rewrite(new URL(`/${locale}/finns/inte`, req.url), { status: 404 });
  }
  return sprak(req);
}

export const config = {
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
