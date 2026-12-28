"use client";

import { behover, langstaFoten } from "@kardua/passform";
import type { Sko } from "@kardua/shopify";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Skokort } from "@/komponenter/Skokort";
import { somPar } from "@/lib/hylla";
import { useKorg } from "@/lib/korg";
import type { Kortsko } from "@/lib/kort";
import { idag, useFotpass, useGillade, useKund } from "@/lib/kund";
import { useArKlient, useForrad } from "@/lib/lager";
import { sitter } from "@/lib/passa";
import { senast } from "@/lib/senast";
import css from "./Fortsatt.module.css";

/** För den som har varit här förut: skorna hon tittade på eller gillade, och det hon har sparat. Ny kund ser ingenting av det här. */
export function Fortsatt({ skor }: { skor: Kortsko[] }) {
  const t = useTranslations("start.fortsatt");
  const klient = useArKlient();
  const pass = useFotpass();
  const gillade = useGillade();
  const { hylla } = useKund();
  const { korg } = useKorg();
  const sedda = useForrad(senast).skor;
  if (!klient) return null;
  const visas = [...new Set([...sedda, ...gillade])].flatMap((h) => skor.find((s) => s.handle === h) ?? []).slice(0, 4);
  const iKorgen = korg?.rader.reduce((n, r) => n + r.antal, 0) ?? 0;
  const vantar = hylla.filter((s) => behover(somPar(s), idag()));
  const mm = pass ? langstaFoten(pass.par).fot.langd : 0;
  const egna = pass?.namn === "Du" || pass?.namn === "You";
  const antal = pass ? skor.filter((s) => sitter(s as Sko, pass.par)).length : 0;
  const rader = [
    iKorgen > 0 && <Link key="korg" href="/varukorg">{t("korg", { antal: iKorgen })}</Link>,
    pass && <Link key="fot" href={{ pathname: "/skor", query: { sitter: "1" } }}>{egna ? t("fotterDu", { mm, antal }) : t("fotter", { namn: pass.namn, mm, antal })}</Link>,
    gillade.length > 0 && <Link key="gillade" href={{ pathname: "/skor", query: { gillade: "1" } }}>{t("gillade", { antal: gillade.length })}</Link>,
    vantar.length > 0 ? <Link key="vard" href="/skohyllan">{t("vard", { antal: vantar.length, namn: vantar[0]!.namn })}</Link>
      : hylla.length > 0 && <Link key="hylla" href="/skohyllan">{t("hylla", { antal: hylla.length })}</Link>,
  ].filter(Boolean);
  if (!rader.length && !visas.length) return null;
  return (
    <section className={`innehall ${css.scen}`} aria-labelledby="fortsatt" data-ensam={!visas.length || undefined}>
      <div className={css.vanster}>
        <h2 id="fortsatt" className="mellan">{t("rubrik")}</h2>
        {rader.length > 0 && <ul>{rader.map((r, i) => <li key={i}>{r}</li>)}</ul>}
      </div>
      {visas.length > 0 && <div className={css.skor} data-antal={visas.length}>{visas.map((s) => <Skokort key={s.handle} sko={s} sizes="(min-width: 900px) 18vw, 42vw" />)}</div>}
    </section>
  );
}
