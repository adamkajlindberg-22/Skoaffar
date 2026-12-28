import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

type Fel = "halen" | "framfot";

/**
 * Vägen till Snörningen, när en annan snörning faktiskt hjälper.
 * En sko som klämmer eller glappar har fel storlek, och då säger vi ingenting om snören.
 */
export function vadSnoretKan(passning: string, bredd: string | null): Fel | null {
  if (passning === "rymlig" || passning === "lite_stor") return "halen";
  /* En sko som är tajt på längden blir inte längre av ett snöre. Bara bredden går att ge efter på. */
  if (passning === "lite_liten" || ((passning === "sitter" || passning === "tajt") && bredd === "smal")) return "framfot";
  return null;
}

export function Snorhjalp({ typ, passning, bredd = null, className }: { /** Ballerinor har inga snören. */ typ: string; passning: string; bredd?: string | null; className?: string }) {
  const t = useTranslations("passning");
  const fel = typ === "ballerina" ? null : vadSnoretKan(passning, bredd);
  return fel && <p className={className}>{t(`snora_${fel}`)} <Link href={{ pathname: "/snorningen", query: { var: fel } }}>{t("snoraOm")}</Link></p>;
}
