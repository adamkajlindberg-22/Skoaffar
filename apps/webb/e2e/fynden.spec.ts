import { expect, test, type Page } from "@playwright/test";

/* Det den oberoende granskningen hittade i verktygen. Ett test per fynd, så att inget av det kommer tillbaka. */
const kund = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("kardua.kund.v1") ?? "null"));
const sko = (over = {}) => ({ id: "a", handle: "trapp", namn: "Trapp", bild: "/bilder/trapp-fri.webp", form: "hog", eu: 42, pris: 1800, material: "lader", vader: ["regn", "slask", "minusgrader"], underlag: ["gata"], burna: [], vardad: null, paVag: false, tillagd: "2026-11-01", ...over });
const med = (page: Page, k: object) => page.addInitScript((v) => { if (!localStorage.getItem("kardua.kund.v1")) localStorage.setItem("kardua.kund.v1", JSON.stringify(v)); }, { personer: [], aktiv: null, hylla: [], svep: [], stad: null, ...k });
const main = (page: Page) => page.getByRole("main");
const h1 = (page: Page) => main(page).getByRole("heading", { level: 1 });

test("sökrutan stängs när man väljer en sko, även på sidan man redan står på", async ({ page }) => {
  await page.goto("/sv/skor/kangor/backe");
  await page.getByRole("button", { name: "Sök", exact: true }).first().click();
  const ruta = page.getByRole("dialog");
  await page.locator("#sok").fill("backe");
  await ruta.getByRole("article").getByRole("link", { name: /Backe/ }).first().click();
  await expect(page.locator("#sok")).toHaveCount(0);
  await expect(h1(page)).toHaveText("Backe");
});

test("Dagens skor byter inte par när man har sagt att man tar dem", async ({ page }) => {
  await med(page, { hylla: [sko(), sko({ id: "b", handle: "backe", namn: "Backe", bild: "/bilder/backe-fri.webp" })] });
  await page.goto("/sv/dagens-skor");
  await main(page).getByRole("button", { name: "Slask" }).click();
  const par = main(page).getByRole("heading", { name: /Ta (Trapp|Backe)/ }).first(), namn = (await par.textContent())!;
  await main(page).getByRole("button", { name: "Jag tar dem i dag" }).click();
  await expect(main(page).getByText(/^Noterat\./)).toBeVisible();
  await page.reload();
  const igen = main(page).getByRole("button", { name: "Slask" });
  if (await igen.isVisible().catch(() => false)) await igen.click();
  await expect(main(page).getByRole("heading", { name: /Ta (Trapp|Backe)/ }).first()).toHaveText(namn);
});

test("samtalet i Fråga ligger kvar när man tittar på en sko och kommer tillbaka", async ({ page }) => {
  await page.goto("/sv/fraga");
  const falt = page.locator("textarea").last();
  await falt.fill("Svarta sneakers");
  await falt.press("Enter");
  await main(page).getByRole("link", { name: /Sent/ }).first().click();
  await expect(h1(page)).toHaveText("Sent");
  await page.goBack();
  await expect(main(page).getByRole("heading", { name: "Svarta sneakers" })).toBeVisible();
  await expect(main(page).getByRole("link", { name: /Sent/ }).first()).toBeVisible();
  await page.reload();
  await expect(main(page).getByRole("heading", { name: "Svarta sneakers" })).toHaveCount(1);
  await page.getByRole("button", { name: "Börja om" }).click();
  await expect(main(page).getByRole("heading", { name: "Svarta sneakers" })).toHaveCount(0);
});

test("går svaret inte fram i Fråga räcker ett tryck för att fråga igen", async ({ page }) => {
  await page.goto("/sv/fraga");
  await page.route("**/api/fraga", (r) => r.abort());
  const falt = page.locator("textarea").last();
  await falt.fill("Vita sneakers");
  await falt.press("Enter");
  const igen = main(page).getByRole("button", { name: "Försök igen" });
  await expect(igen).toBeVisible();
  await page.unroute("**/api/fraga");
  await igen.click();
  await expect(main(page).getByRole("link", { name: /Kvarter/ }).first()).toBeVisible();
  await expect(main(page).getByRole("heading", { name: "Vita sneakers" })).toHaveCount(1);
});

test("priset läses som man skriver det, och ett omöjligt tal sägs till om", async ({ page }) => {
  await med(page, { hylla: [sko()] });
  await page.goto("/sv/skohyllan");
  await page.getByRole("button", { name: "Lägg till skor" }).first().click();
  const ruta = page.getByRole("dialog");
  await ruta.locator("#hnamn").fill("Tofflorna");
  await ruta.getByRole("group", { name: /väder/i }).or(ruta).getByRole("button", { name: "Torrt" }).first().click();
  await ruta.locator("#hpris").fill("gratis");
  await ruta.getByRole("button", { name: "Ställ på hyllan" }).click();
  await expect(ruta.getByText("Skriv priset i hela kronor.")).toBeVisible();
  await expect(ruta.locator("#hpris")).toBeFocused();
  await ruta.locator("#hpris").fill("1 349,50 kr");
  await ruta.locator("#hstorlek").fill("42,5");
  await ruta.getByRole("button", { name: "Ställ på hyllan" }).click();
  await expect.poll(async () => { const s = (await kund(page)).hylla.find((x: { namn: string }) => x.namn === "Tofflorna"); return s && [s.pris, s.eu]; }).toEqual([1350, 42.5]);
});

test("det sista svepet går också att ångra", async ({ page }) => {
  await page.goto("/sv/svep");
  await page.getByRole("button", { name: "Svep själv" }).click();
  const antal = Number((await page.getByText(/^1 av \d+$/).first().innerText()).split(" av ")[1]);
  for (let i = 1; i <= antal; i++) {
    if (i > 1) await expect(page.getByText(`${i} av ${antal}`).first()).toBeVisible();
    await page.getByRole("button", { name: i % 2 ? "Gilla" : "Nästa", exact: true }).click();
  }
  await expect(page.getByText(`av ${antal}.`).first()).toBeVisible();
  await page.getByRole("button", { name: "Ångra senaste" }).click();
  await expect(page.getByText(`${antal} av ${antal}`).first()).toBeVisible();
});

test("Förra frågan i Hjälp mig välja fungerar även när man kom hit från en länk", async ({ page }) => {
  await page.goto("/sv/skor");
  await page.goto("/sv/hjalp-mig-valja?for=kontor&till=marin");
  await expect(h1(page)).toHaveText("Vilken storlek brukar du ha?");
  await main(page).getByRole("button", { name: "Förra frågan" }).click();
  await expect(h1(page)).toHaveText("Vad har du på dig?");
  await expect(page).toHaveURL(/hjalp-mig-valja\?for=kontor$/);
});

test("en sko som ingen liknande sitter som visar ändå andra skor", async ({ page }) => {
  await med(page, { personer: [{ id: "p", namn: "Maja", par: { vanster: { langd: 215, fel: 1 }, hoger: { langd: 216, fel: 1 }, metod: "linjal" }, uppdaterad: "2026-12-20T10:00:00Z" }], aktiv: "p" });
  await page.goto("/sv/skor/kangor/backe");
  await expect(page.locator("#liknande").getByRole("article").first()).toBeVisible();
});

test("från hyllan öppnas skötseln med skons eget material", async ({ page }) => {
  await med(page, { hylla: [sko({ material: "mocka", namn: "Mockorna", handle: null, burna: ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05"] })] });
  await page.goto("/sv/skohyllan");
  const lank = main(page).locator('a[href*="/skovard"]').first();
  await expect(lank).toHaveAttribute("href", /material=mocka/);
  await lank.click();
  await expect(main(page).getByRole("button", { name: "Mocka", pressed: true }).or(main(page).getByRole("radio", { name: "Mocka", checked: true })).first()).toBeVisible();
});
