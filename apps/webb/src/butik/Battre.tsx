"use client";

import type { Fotpar } from "@kardua/passform";
import type { Sko } from "@kardua/shopify";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import { skrivTal } from "@/lib/form";
import { katalog } from "@/lib/katalog";
import { basta } from "@/lib/passa";

/** När ingen storlek av skon sitter: högst två av samma sort som gör det. Samma modell i en annan färg och läst kommer först. */
export function Battre({ sko, par, farger }: { sko: Pick<Sko, "handle" | "kategori">; par: Fotpar; farger: string[] }) {
  const t = useTranslations("passning");
  const sprak = useLocale();
  const [alla, sattAlla] = useState<Sko[] | null>(null);
  useEffect(() => { katalog().then(sattAlla, () => {}); }, []);
  const passar = (alla ?? [])
    .filter((s) => s.kategori === sko.kategori && s.handle !== sko.handle)
    .flatMap((s) => { const b = basta(s, par); return b?.passning === "sitter" ? [{ s, eu: b.storlek.eu }] : []; })
    .sort((a, b) => Number(farger.includes(b.s.handle)) - Number(farger.includes(a.s.handle)))
    .slice(0, 2);
  if (!passar.length) return null;
  return (
    <p className="liten">{t("battre")} {passar.map(({ s, eu }, i) => (
      <span key={s.handle}>{i > 0 && ", "}<Link href={{ pathname: "/skor/[kategori]/[sko]", params: { kategori: s.kategori, sko: s.handle } }}>{t("battreI", { namn: s.namn, storlek: skrivTal(eu, sprak) })}</Link></span>
    ))}</p>
  );
}
