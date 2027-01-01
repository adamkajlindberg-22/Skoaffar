/* Länkversionen har ingen server och inget serverminne. Skorna ligger i koden och hämtas direkt. */
export const unstable_cache = <T,>(hamta: T): T => hamta;
export const revalidateTag = () => {};
