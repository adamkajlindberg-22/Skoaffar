import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { texter } from "@kardua/texter";
import { routing } from "./routing";

export default getRequestConfig(async ({ requestLocale }) => {
  const onskat = await requestLocale;
  const locale = hasLocale(routing.locales, onskat) ? onskat : routing.defaultLocale;
  return { locale, messages: texter[locale], timeZone: "Europe/Stockholm" };
});
