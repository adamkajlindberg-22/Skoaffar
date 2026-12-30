import { getLocale, getTranslations } from "next-intl/server";
import { lagtavla } from "@/lib/server/lagtavla";
import css from "./Text.module.css";

/** EU:s meddelande om reklamationsrätten, så som kommissionen har ritat det. */
export async function Lagtavla() {
  const [sprak, t] = await Promise.all([getLocale(), getTranslations("textsidor")]);
  const bild = lagtavla(sprak);
  /* eslint-disable-next-line @next/next/no-img-element -- en officiell bild i vektorform som inte ska göras om */
  return bild && <img src={bild} alt={t("lagtavla")} className={css.lagtavla} />;
}
