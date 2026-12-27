import { ikoner } from "@kardua/design";

export function Ikon({ namn, storlek = 24, aktiv = false }: { namn: keyof typeof ikoner; storlek?: number; aktiv?: boolean }) {
  return (
    <svg width={storlek} height={storlek} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={aktiv ? 2.2 : 1.6} strokeLinejoin="round" aria-hidden="true">
      <path d={ikoner[namn]} />
    </svg>
  );
}
