import type { BrowserContext, Page } from "@playwright/test";

/** Det som sticker ut till höger om skärmen och gör att sidan går att dra i sidled. Tomt när allt ryms. */
export const sticker = (page: Page) => page.evaluate(() => {
  const bredd = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth <= bredd) return [];
  /* Det som ligger i en egen rullande eller avklippt ruta räknas inte. */
  const klippt = (e: Element): boolean => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (getComputedStyle(p).overflowX !== "visible") return true; return false; };
  const ut = [...document.body.querySelectorAll("*")].filter((e) => e.getBoundingClientRect().right > bredd + 0.5 && !klippt(e));
  return [`sidan är ${document.documentElement.scrollWidth} av ${bredd}`, ...ut.slice(0, 8).map((e) => `${e.tagName.toLowerCase()}.${String(e.className).slice(0, 60)} till ${Math.round(e.getBoundingClientRect().right)}`)];
});

/** Safari skriver så här om en hämtning som avbröts när kunden gick vidare till nästa sida. Det är inget fel på sidan. */
export const avbruten = (s: string) => /due to access control checks/.test(s);

/** Ger en funktion som läser det sidan har kopierat. Bara Chrome låter ett test läsa det riktiga urklippet. I Safari och Firefox fångas det sidan skriver. Anropas innan sidan öppnas. */
export async function urklipp(page: Page, context: BrowserContext): Promise<() => Promise<string>> {
  if (context.browser()?.browserType().name() === "chromium") {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    return () => page.evaluate(() => navigator.clipboard.readText());
  }
  await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", { value: { writeText: (s: string) => { (window as unknown as { urklipp: string }).urklipp = s; return Promise.resolve(); } } }));
  return () => page.evaluate(() => (window as unknown as { urklipp: string }).urklipp);
}
