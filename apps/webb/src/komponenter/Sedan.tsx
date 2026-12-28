import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { verktygsvag, type Verktygsnamn } from "@/lib/verktygen";
import { Foto } from "./Foto";
import css from "./Sedan.module.css";

type Till = Exclude<Verktygsnamn, "golvet">;
const nasta = {
  fotpasset: ["valj", "/bilder/dans.webp", "72% 80%"],
  rontgen: ["jamfor", "/bilder/disk.webp", "66% 88%"],
  matcha: ["studion", "/bilder/studio.webp", "50% 70%"],
  jamfor: ["valj", "/bilder/dans.webp", "72% 80%"],
  studion: ["matcha", "/bilder/kontor.webp", "76% 84%"],
  provrundan: ["hyllan", "/bilder/hyllan-fylld.webp", "46% 50%"],
  hyllan: ["matcha", "/bilder/kontor.webp", "76% 84%"],
  dagens: ["skovard", "/bilder/skovard.webp", "60% 60%"],
  snorningen: ["provrundan", "/bilder/provrunda.webp", "72% 78%"],
  packa: ["skovard", "/bilder/skovard.webp", "60% 60%"],
  skovard: ["hyllan", "/bilder/hyllan-fylld.webp", "46% 50%"],
} as const satisfies Partial<Record<Verktygsnamn, readonly [Till, string, string]>>;

/** Sist på varje verktyg: det man oftast vill göra härnäst, i stället för att sidan bara tar slut. */
export function Sedan({ fran }: { fran: keyof typeof nasta }) {
  const t = useTranslations("sedan");
  const [till, src, fokus] = nasta[fran];
  return (
    <section className={css.band} aria-labelledby="sedan">
      <div className={css.foto}><Foto src={src} alt="" fill sizes="(min-width: 900px) 70vw, 134vw" quality={86} style={{ objectPosition: fokus }} /></div>
      <div className={css.text}>
        <h2 id="sedan" className="rubrik">{t(`${fran}.rubrik`)}</h2>
        <p className="ingress">{t(`${fran}.text`)}</p>
        <Link href={verktygsvag(till, undefined)!} className="knapp knapp-ram">{t(`${fran}.knapp`)}</Link>
      </div>
    </section>
  );
}
