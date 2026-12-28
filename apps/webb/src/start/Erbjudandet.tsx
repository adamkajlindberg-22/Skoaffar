import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import type { EnkelVag } from "@/i18n/routing";
import { Slinga } from "@/komponenter/Slinga";
import css from "./Erbjudandet.module.css";

const steg: { namn: "innan" | "valet" | "hemma" | "sedan"; href: EnkelVag }[] = [
  { namn: "innan", href: "/fotpasset" },
  { namn: "valet", href: "/fraga" },
  { namn: "hemma", href: "/frakt-och-retur" },
  { namn: "sedan", href: "/skohyllan" },
];

/** Det alla kunder får, från första måttet till sista lagningen. Bara sådant som finns och går att kontrollera. */
export function Erbjudandet({ bild }: { bild: ReactNode }) {
  const t = useTranslations("start.erbjudande");
  return (
    <section className={css.scen} aria-labelledby="erbjudandet">
      <div className={css.miljo}>
        <Slinga namn="verkstad" bild={bild} />
      </div>
      <div className={`innehall ${css.topp}`}>
        <h2 id="erbjudandet" className="rubrik">{t("rubrik")}</h2>
        <p className="ingress">{t("text")}</p>
      </div>
      <ol className={`innehall ${css.steg}`}>
        {steg.map(({ namn, href }) => (
          <li key={namn}>
            <h3 className="mellan">{t(`${namn}.rubrik`)}</h3>
            <p>{t(`${namn}.text`)}</p>
            <Link href={href}>{t(`${namn}.lank`)}</Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
