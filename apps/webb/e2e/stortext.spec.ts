import { chromium, expect, test } from "@playwright/test";

/* En kund med dubbel textstorlek i webbläsarens inställningar. Inget får sticka utanför skärmen. */
const vagar = ["", "/skor", "/skor/sneakers/omvag", "/verktyg", "/fotpasset", "/skorontgen", "/matcha", "/hjalp-mig-valja", "/hjalp-mig-valja?for=regn", "/hjalp-mig-valja?for=fest&till=svart", "/hjalp-mig-valja?for=fest&till=svart&storlek=39&max=1500", "/jamfor", "/skohyllan", "/dagens-skor", "/svep", "/skovard", "/snorningen", "/packa", "/provrundan", "/skor/kangor/backe?golv=43", "/varukorg", "/studion", "/fraga", "/konto", "/guider", "/angra", "/kundservice", "/kopvillkor", "/kakor", "/om-oss"];

test("sidorna håller ihop med dubbel textstorlek", async ({ baseURL }, info) => {
  test.skip(info.project.name !== "mobil", "Provas en gång, på telefonens bredd.");
  test.setTimeout(90_000);
  const b = await chromium.launch({ args: ["--blink-settings=defaultFontSize=32"] });
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  const fel: string[] = [];
  await Promise.all([0, 1, 2, 3].map(async (n) => {
    const s = await c.newPage();
    for (let i = n; i < vagar.length; i += 4) {
      await s.goto(`${baseURL}/sv${vagar[i]}`);
      /* Först när typsnittet är på plats är orden så breda som kunden ser dem. */
      await s.evaluate(() => document.fonts.ready);
      await s.waitForTimeout(300);
      const [storlek, spill, avhuggna] = await s.evaluate(() => [
        getComputedStyle(document.documentElement).fontSize,
        document.documentElement.scrollWidth - innerWidth,
        [...document.querySelectorAll("footer a")].filter((a) => a.getBoundingClientRect().right > innerWidth).map((a) => a.textContent).join(", "),
      ] as const);
      if (storlek !== "32px" || spill > 0 || avhuggna) fel.push(`${vagar[i] || "/"} ${storlek} +${spill} ${avhuggna}`);
    }
  }));
  await b.close();
  expect(fel).toEqual([]);
});
