import type { Dagensval, Dagsvader } from "./dagens";
import { vadernyckel, vardnyckel } from "./dagens";
import { t, tfri } from "./texter";

export function vaderrad(vader: Pick<Dagsvader, "lage" | "fran">): string {
  const { nyckel, tim } = vadernyckel(vader);
  return t(nyckel, tim === null ? undefined : { tid: tfri(`dagens.klockan.${tim}`) });
}
export const parrad = (val: Dagensval): string => (val.sko ? t("dagens.ta", { sko: val.sko.namn }) : t("dagens.ingetPar"));
export const vardrad = (val: Dagensval): string => (val.vard ? t(vardnyckel[val.vard]) : "");
