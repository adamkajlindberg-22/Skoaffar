import { texter } from "@kardua/texter";
import { createTranslator } from "next-intl";
import type { Sprakkod } from "@/i18n/routing";

let sprak: Sprakkod = "sv";
export const setRequestLocale = (l: Sprakkod) => { sprak = l; };
export const getLocale = async () => sprak;
export const getMessages = async () => texter[sprak];
export async function getTranslations(val?: string | { locale?: Sprakkod; namespace?: string }) {
  const { locale = sprak, namespace } = typeof val === "string" ? { namespace: val } : (val ?? {});
  return createTranslator({ locale, namespace: namespace as never, messages: texter[locale] as never, timeZone: "Europe/Stockholm" });
}
