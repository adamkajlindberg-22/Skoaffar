"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { getPathname } from "@/i18n/navigation";
import type { Sprakkod } from "@/i18n/routing";
import { dela } from "@/lib/dela";

/** Skicka skon till någon. Storleken man har valt följer med i länken, men mottagarens egna mått går före. */
export function Dela({ titel, text, href }: { titel: string; text: string; href: Parameters<typeof getPathname>[0]["href"] }) {
  const t = useTranslations("gemensamt");
  const sprak = useLocale() as Sprakkod;
  const [svar, sattSvar] = useState<"kopierad" | "fel" | null>(null);
  return (
    <>
      <button type="button" className="textknapp" onClick={async () => sattSvar(await dela({ title: titel, text, url: new URL(getPathname({ locale: sprak, href }), location.href).href }))} onBlur={() => sattSvar(null)}>{t(svar === "kopierad" ? "delad" : "dela")}<span className="dold"> {titel}</span></button>
      <span role="status" className={svar === "fel" ? "fel" : "dold"}>{svar && t(svar === "fel" ? "delaFel" : "delad")}</span>
    </>
  );
}
