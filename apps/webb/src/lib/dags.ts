"use client";

/** Väntar tills ytan närmar sig skärmen och sidan har en lugn stund. Ger en funktion som avbryter. */
export function narDetArDags(el: Element, gor: () => void, marginal = "60% 0px"): () => void {
  let klar = false;
  const kor = () => { if (!klar) { klar = true; gor(); } };
  const o = new IntersectionObserver(([e]) => {
    if (!e?.isIntersecting) return;
    o.disconnect();
    if ("requestIdleCallback" in window) requestIdleCallback(kor, { timeout: 800 });
    else setTimeout(kor, 120);
  }, { rootMargin: marginal });
  o.observe(el);
  return () => { klar = true; o.disconnect(); };
}
