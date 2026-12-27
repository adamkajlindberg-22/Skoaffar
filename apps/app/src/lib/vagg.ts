/* Var skorna står på den fotograferade hyllan: två på varje plan, och alltid minst tre plan. */
const forsta = [[0, 0], [1, 1], [2, 0], [0, 1], [1, 0], [2, 1]] as const;

/** De tre första skorna får varsitt plan. Sedan fylls planen på, uppifrån och ner. */
export function platsPa(nr: number): { rad: number; kol: 0 | 1 } {
  const f = forsta[nr];
  return f ? { rad: f[0], kol: f[1] } : { rad: Math.floor(nr / 2), kol: nr % 2 ? 1 : 0 };
}

export const rader = (antal: number) => Math.max(3, Math.ceil(antal / 2));
