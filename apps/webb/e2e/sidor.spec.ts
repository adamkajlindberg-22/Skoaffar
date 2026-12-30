import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const par: [string, string][] = [
  ["", ""], ["skor", "shoes"], ["skor/kangor", "shoes/kangor"], ["skor/sneakers/omvag", "shoes/sneakers/omvag"], ["skor/kangor/trapp", "shoes/kangor/trapp"],
  ["verktyg", "tools"], ["fotpasset", "foot-passport"], ["skorontgen", "shoe-xray"], ["studion", "studio"], ["fraga", "ask"], ["matcha", "match"], ["hjalp-mig-valja", "help-me-choose"],
  ["hjalp-mig-valja?for=kontor", "help-me-choose?for=kontor"], ["hjalp-mig-valja?for=kontor&till=marin&storlek=42", "help-me-choose?for=kontor&till=marin&storlek=42"], ["hjalp-mig-valja?for=kontor&till=marin&storlek=42&max=2000", "help-me-choose?for=kontor&till=marin&storlek=42&max=2000"], ["svep", "swipe"], ["jamfor", "compare"], ["skohyllan", "shelf"], ["dagens-skor", "todays-shoes"], ["skovard", "shoe-care"], ["snorningen", "lacing"], ["packa", "pack"], ["provrundan", "home-fitting"],
  ["varukorg", "cart"], ["tack", "thank-you"], ["konto", "account"], ["angra", "withdraw"], ["reklamation", "complaints"], ["kundservice", "customer-service"], ["frakt-och-retur", "shipping-and-returns"],
  ["guider", "guides"], ["guider/mata-foten", "guides/mata-foten"], ["guider/brollop-pa-gras", "guides/brollop-pa-gras"], ["kopvillkor", "terms"], ["integritet", "privacy"], ["kakor", "cookies"], ["tillganglighet", "accessibility"], ["om-oss", "about"], ["finns-inte", "not-here"],
];

test.use({ contextOptions: { reducedMotion: "reduce" } });

for (const [sv, en] of par) for (const vag of [`/sv/${sv}`, `/en/${en}`]) {
  test(`${vag} håller måttet`, async ({ page }) => {
    const fel: string[] = [];
    page.on("console", (m) => { if (m.type() === "error" && !(sv === "finns-inte" && m.text().includes("404"))) fel.push(m.text()); });
    page.on("pageerror", (e) => fel.push(e.message));
    const svar = await page.goto(vag.replace(/\/$/, ""), { waitUntil: "load" });
    expect(svar?.status()).toBe(sv === "finns-inte" ? 404 : 200);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("html")).toHaveAttribute("lang", vag.slice(1, 3));
    await page.waitForTimeout(400);
    /* Byxfärgen i fotot ligger bakom en mask som axe inte kan läsa. Ibland tror axe att färgen täcker hela fotot, texten med. */
    await page.addStyleTag({ content: '[class*="byxor"] { visibility: hidden !important; }' });
    const bredd = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    expect(bredd[0], "sidan får inte gå att skrolla i sidled").toBeLessThanOrEqual(bredd[1]!);
    const { violations } = await new AxeBuilder({ page: page as never }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => `${n.target.join(" ")} ${n.any[0]?.message ?? ""} bakom: ${n.any[0]?.relatedNodes?.map((r) => r.target.join(" ")).join(", ") ?? ""}`).slice(0, 4).join(" | ")}`)).toEqual([]);
    expect(fel).toEqual([]);
  });
}
