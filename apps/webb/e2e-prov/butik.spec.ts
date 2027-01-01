import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { adressen, felen, skorna } from "./hjalp";

/* Butiken med 240 skor: sorterna, filtren, ordningen, sökningen och vägen tillbaka. */
const korten = (page: Page) => page.locator("main article > a");
/* Räknaren säger "Hämtar skorna" tills alla har kommit. */
const antalSkor = (page: Page, antal: number) => expect(page.getByRole("status").first()).toHaveText(new RegExp(`^${antal} sko`));
const inteForBred = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), "sidan är bredare än skärmen").toBeLessThanOrEqual(0);

test("filtren räknar rätt, syns som egna knappar och går att ta bort", async ({ page, request }) => {
  const fel = felen(page), alla = await skorna(request);
  await page.goto("/sv/skor");
  await antalSkor(page, alla.length);
  await page.getByRole("button", { name: "Filter", exact: true }).click();
  const ruta = page.getByRole("dialog");
  await ruta.getByRole("button", { name: "42", exact: true }).click();
  await ruta.getByRole("button", { name: /^Högst 1\s200\skr$/ }).click();
  const ratt = alla.filter((s) => s.pris.belopp <= 1200 && s.storlekar.some((x) => x.eu === 42 && x.iLager)).length;
  await ruta.getByRole("button", { name: new RegExp(`^Visa ${ratt} sko`) }).click();
  await expect(ruta).toBeHidden();
  await antalSkor(page, ratt);
  await expect(page).toHaveURL(/storlek=42/);
  await page.reload();
  await antalSkor(page, ratt);
  await page.getByRole("button", { name: "Ta bort Storlek 42" }).click();
  await antalSkor(page, alla.filter((s) => s.pris.belopp <= 1200).length);
  await inteForBred(page);
  expect(fel).toEqual([]);
});

test("ordningen efter pris stämmer, och Visa fler fortsätter där man var", async ({ page, request }) => {
  const alla = await skorna(request), billigast = alla.map((s) => s.pris.belopp).sort((a, b) => a - b);
  await page.goto("/sv/skor?sort=pris");
  await expect.poll(() => korten(page).count()).toBeGreaterThan(20);
  const forst = await korten(page).count();
  await page.getByRole("button", { name: /^Visa \d+ till$/ }).click();
  await expect.poll(() => korten(page).count()).toBeGreaterThan(forst);
  const handles = await korten(page).evaluateAll((a) => a.map((x) => (x as HTMLAnchorElement).pathname.split("/").at(-1)!));
  const priser = handles.map((h) => alla.find((s) => s.handle === decodeURIComponent(h))!.pris.belopp);
  expect(priser).toEqual(billigast.slice(0, priser.length));
  /* In på en sko långt ner och tillbaka igen: samma lista, samma plats. */
  const sko = korten(page).nth(forst + 3);
  await sko.scrollIntoViewIfNeeded();
  const y = await page.evaluate(() => scrollY);
  await sko.click();
  await expect(page).toHaveURL(new RegExp(`${handles[forst + 3]}`));
  await expect(page.locator("h1")).toBeVisible();
  await page.goBack();
  await expect.poll(() => korten(page).count()).toBe(handles.length);
  await expect.poll(async () => Math.abs((await page.evaluate(() => scrollY)) - y)).toBeLessThan(200);
});

test("trycker man på Visa fler innan alla skor har kommit säger knappen det, och trycket räknas", async ({ page }) => {
  let slapp = () => {};
  const kom = new Promise<void>((r) => { slapp = r; });
  await page.route("**/api/skor/**", async (r) => { await kom; await r.continue(); });
  for (const vag of ["/sv/skor", "/sv/skor?sort=pris"]) {
    await page.goto(vag);
    const fore = await korten(page).count();
    await page.getByRole("button", { name: /^(Visa \d+ till|Hämtar skorna)$/ }).click();
    await expect(page.getByRole("button", { name: "Hämtar skorna" })).toBeVisible();
    expect(await korten(page).count()).toBe(fore);
    if (vag.includes("sort")) slapp();
  }
  await expect.poll(() => korten(page).count()).toBe(48);
  await expect(page.getByRole("button", { name: /^Visa \d+ till$/ })).toBeVisible();
});

test("varje sort har en sida som bara visar den sorten", async ({ page, request }) => {
  const alla = await skorna(request);
  await page.goto("/sv/skor");
  const sorter = [...new Set(alla.map((s) => s.kategori))];
  const lankar = await page.getByRole("navigation", { name: "Kategorier" }).getByRole("link").evaluateAll((a) => a.map((x) => (x as HTMLAnchorElement).pathname));
  expect(lankar.filter((l) => l !== "/sv/skor").sort()).toEqual(sorter.map((s) => `/sv/skor/${s}`).sort());
  for (const s of sorter) {
    await page.goto(`/sv/skor/${s}`);
    await antalSkor(page, alla.filter((x) => x.kategori === s).length);
    expect((await korten(page).evaluateAll((a) => a.map((x) => (x as HTMLAnchorElement).pathname.split("/")[3]))).every((x) => x === s), s).toBe(true);
  }
  expect((await request.get("/sv/skor/skidor")).status()).toBe(404);
});

test("sökrutan hittar en sko långt ner, och säger till när inget finns", async ({ page, request }) => {
  const fel = felen(page), sko = (await skorna(request)).at(-20)!;
  await page.goto(`/sv/skor?q=${encodeURIComponent(sko.namn)}`);
  await expect(page.locator(`main article > a[href*="${sko.handle}"]`).first()).toBeVisible();
  await page.goto("/sv/skor?q=svarta+pumps");
  await expect.poll(async () => (await korten(page).evaluateAll((a) => a.map((x) => (x as HTMLAnchorElement).pathname.split("/")[3]))).join()).toMatch(/^pumps(,pumps)*$/);
  await page.goto("/sv/skor?q=xyzzy+qwrt");
  await expect(page.getByRole("button", { name: "Rensa filtren" })).toBeVisible();
  await page.getByRole("button", { name: "Rensa filtren" }).click();
  await expect.poll(() => korten(page).count()).toBeGreaterThan(20);
  expect(fel).toEqual([]);
});

test("skor med luckor och långa namn går att läsa och använda, även med dubbel textstorlek", async ({ page, request }) => {
  const fel = felen(page), alla = await skorna(request);
  const val = [alla.find((s) => s.storlekar.every((x) => !x.matt))!, [...alla].sort((a, b) => b.namn.length - a.namn.length)[0]!, alla.find((s) => s.storlekar.some((x) => x.pris))!, alla.find((s) => s.storlekar.every((x) => !x.iLager))!];
  for (const s of val) {
    await page.goto(adressen(s));
    await expect(page.locator("h1")).toHaveText(s.namn);
    await inteForBred(page);
    expect((await new AxeBuilder({ page: page as never }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations.map((v) => `${s.handle}: ${v.id}`)).toEqual([]);
    await page.addStyleTag({ content: "html{font-size:200% !important}" });
    await inteForBred(page);
  }
  expect(fel).toEqual([]);
});
