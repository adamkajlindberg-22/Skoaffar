import type { Metadata, Viewport } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import localFont from "next/font/local";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { routing } from "@/i18n/routing";
import { Korglada } from "@/komponenter/Korglada";
import { Sidfot } from "@/komponenter/Sidfot";
import { Skal } from "@/komponenter/Skal";
import { Sokruta } from "@/komponenter/Sokruta";
import { Synk } from "@/komponenter/Synk";
import { Texter } from "@/komponenter/Texter";
import { TidigaTryck } from "@/komponenter/TidigaTryck";
import "../globals.css";

const mona = localFont({
  src: "../Kardua.woff2",
  variable: "--mona",
  weight: "200 900",
  display: "swap",
  declarations: [{ prop: "font-stretch", value: "75% 125%" }],
});

const oppen = process.env.KARDUA_OPPEN === "1";

export const generateStaticParams = () => routing.locales.map((locale) => ({ locale }));

export const viewport: Viewport = { themeColor: "#F6F7F5", viewportFit: "cover", colorScheme: "light" };

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "meta" });
  return {
    metadataBase: new URL(process.env.KARDUA_ADRESS || "http://localhost:3000"),
    title: { default: t("titel"), template: t("mall") },
    description: t("beskrivning"),
    applicationName: "Kardua",
    robots: oppen ? undefined : { index: false, follow: false },
    openGraph: { siteName: "Kardua", type: "website", locale: locale === "sv" ? "sv_SE" : "en_GB", images: [{ url: "/delning.jpg", width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image" },
    formatDetection: { telephone: false },
    appleWebApp: { capable: true, title: "Kardua", statusBarStyle: "default" },
  };
}

/* Snöret i loggan träs bara vid första besöket. Körs innan sidan målas. */
const besok = `try{if(sessionStorage.getItem("kardua.besok"))document.documentElement.dataset.besokt="";sessionStorage.setItem("kardua.besok","1")}catch(e){}`;

/* Tryck på knappar innan sidan har vaknat sparas här och utförs av TidigaTryck. När React väl lyssnar tar det hand om trycken själv. */
const tidiga = `(function(d,k){window.kardua_tidiga=k;d.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest('button[type="button"]');if(b&&!Object.keys(d).some(function(n){return n.indexOf("__reactContainer$")===0})&&!k.some(function(x){return x.b===b}))k.push({b:b,t:Date.now()})},true)})(document,[])`;

export default async function Layout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("gemensamt");
  return (
    <html lang={locale} className={mona.variable} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: `${besok};${tidiga}` }} />
        <a href="#innehall" className="knapp hoppa">{t("hoppa")}</a>
        <Texter>
          <Skal />
          <main id="innehall" tabIndex={-1}>{children}</main>
          <Sidfot />
          <Korglada />
          <Sokruta />
          <Synk />
          <TidigaTryck />
        </Texter>
      </body>
    </html>
  );
}
