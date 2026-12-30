import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["sv", "en"],
  defaultLocale: "sv",
  localePrefix: "always",
  pathnames: {
    "/": "/",
    "/skor": { en: "/shoes" },
    "/skor/[kategori]": { en: "/shoes/[kategori]" },
    "/skor/[kategori]/[sko]": { en: "/shoes/[kategori]/[sko]" },
    "/verktyg": { en: "/tools" },
    "/skorontgen": { en: "/shoe-xray" },
    "/fotpasset": { en: "/foot-passport" },
    "/studion": { en: "/studio" },
    "/skovard": { en: "/shoe-care" },
    "/snorningen": { en: "/lacing" },
    "/packa": { en: "/pack" },
    "/provrundan": { en: "/home-fitting" },
    "/hjalp-mig-valja": { en: "/help-me-choose" },
    "/matcha": { en: "/match" },
    "/fraga": { en: "/ask" },
    "/svep": { en: "/swipe" },
    "/jamfor": { en: "/compare" },
    "/skohyllan": { en: "/shelf" },
    "/dagens-skor": { en: "/todays-shoes" },
    "/varukorg": { en: "/cart" },
    "/tack": { en: "/thank-you" },
    "/konto": { en: "/account" },
    "/guider": { en: "/guides" },
    "/guider/[guide]": { en: "/guides/[guide]" },
    "/angra": { en: "/withdraw" },
    "/kundservice": { en: "/customer-service" },
    "/reklamation": { en: "/complaints" },
    "/frakt-och-retur": { en: "/shipping-and-returns" },
    "/kopvillkor": { en: "/terms" },
    "/integritet": { en: "/privacy" },
    "/kakor": { en: "/cookies" },
    "/tillganglighet": { en: "/accessibility" },
    "/om-oss": { en: "/about" },
  },
});

export type Sprakkod = (typeof routing.locales)[number];
export type Vag = keyof typeof routing.pathnames;
export type EnkelVag = Exclude<Vag, `${string}[${string}`>;
