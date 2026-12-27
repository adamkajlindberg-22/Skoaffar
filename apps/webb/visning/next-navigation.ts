import { use, useMemo } from "react";
import { Plats } from "./vag";

export class Finnsinte extends Error {}
export const notFound = (): never => { throw new Finnsinte(); };
export const useParams = () => { const { sprak, params } = use(Plats); return { locale: sprak, ...params }; };
export function useSearchParams() {
  const { fraga } = use(Plats);
  return useMemo(() => new URLSearchParams(fraga), [fraga]);
}
