import { expect, test, type Page } from "@playwright/test";

/* Hjälp mig välja, från första frågan till skon, och nästa steg efter verktygen. */
const spara = (page: Page, k: object) => page.addInitScript((v) => { if (!localStorage.getItem("kardua.kund.v1")) localStorage.setItem("kardua.kund.v1", JSON.stringify(v)); }, { personer: [], aktiv: null, hylla: [], svep: [], stad: null, ...k });
const fotter = { personer: [{ id: "p", namn: "Maja", par: { vanster: { langd: 264, fel: 2 }, hoger: { langd: 267, fel: 2 }, metod: "linjal" }, uppdaterad: "2026-12-20T10:00:00Z" }], aktiv: "p" };
const main = (page: Page) => page.getByRole("main");
const h1 = (page: Page) => main(page).getByRole("heading", { level: 1 });

test("fyra frågor leder till ett par med skälen, och bakåt går till förra frågan", async ({ page }) => {
  await page.goto("/sv/hjalp-mig-valja");
  await expect(h1(page)).toHaveText("Vart ska skorna?");
  await main(page).getByRole("button", { name: "Kontoret" }).click();
  await expect(h1(page)).toHaveText("Vad har du på dig?");
  await expect(h1(page)).toBeFocused();
  await main(page).getByRole("button", { name: "Marinblått" }).click();
  await main(page).getByRole("button", { name: "42", exact: true }).click();
  await expect(h1(page)).toHaveText("Vad får de kosta?");
  await page.goBack();
  await expect(h1(page)).toHaveText("Vilken storlek brukar du ha?");
  await page.goForward();
  await main(page).getByRole("button", { name: /Högst 2/ }).click();
  await expect(h1(page)).toHaveText("Ta Foajé.");
  await expect(main(page).getByText("41 borde sitta. Räknat på att du brukar ha 42.").first()).toBeVisible();
  await main(page).getByRole("link", { name: "Se Foajé i 41" }).click();
  await expect(page).toHaveURL(/\/skor\/loafers\/foaje\?storlek=41/);
  await expect(page.getByRole("radio", { name: /^41(\D|$)/ }).first()).toBeChecked();
});

test("ett svar går att ändra utan att börja om", async ({ page }) => {
  await page.goto("/sv/hjalp-mig-valja?for=kontor&till=marin&storlek=42&max=2000");
  await main(page).getByRole("button", { name: "Ändra: Kontoret" }).click();
  await main(page).getByRole("button", { name: "Löprundan" }).click();
  await expect(h1(page)).toHaveText("Ta Varv.");
  await expect(page).toHaveURL(/for=lopning/);
});

test("stämmer inget par på allt sägs det", async ({ page }) => {
  await page.goto("/sv/hjalp-mig-valja?for=skog&storlek=42&max=1000");
  await expect(main(page).getByText("Inget par stämmer på allt. Det här är närmast.")).toBeVisible();
  await expect(main(page).getByText(/över din gräns/).first()).toBeVisible();
});

test("den som har mätt fötterna slipper frågan om storlek", async ({ page }) => {
  await spara(page, fotter);
  await page.goto("/sv/hjalp-mig-valja?for=hemma");
  await expect(h1(page)).toHaveText("Vad får de kosta?");
  await expect(main(page).getByText("Fråga 2 av 2")).toBeVisible();
  await main(page).getByRole("button", { name: /spelar ingen roll/ }).click();
  await expect(h1(page)).toHaveText("Ta Söndag.");
  await expect(main(page).getByRole("link", { name: "Maja, 267 mm" })).toBeVisible();
});

test("vägen till Fotpasset och tillbaka tappar inga svar", async ({ page }) => {
  await page.goto("/sv/hjalp-mig-valja?for=kontor&till=marin");
  await main(page).getByRole("link", { name: "Mät fötterna i stället" }).click();
  await page.locator("#fotmatt").fill("264");
  await page.locator("#fotmatt").press("Enter");
  await page.locator("#fotmatt").fill("266");
  await page.locator("#fotmatt").press("Enter");
  await page.locator("#fotnamn").press("Enter");
  await main(page).getByRole("link", { name: "Tillbaka till frågorna" }).click();
  await expect(h1(page)).toHaveText("Vad får de kosta?");
  await expect(page).toHaveURL(/for=kontor&till=marin/);
});

test("varje verktyg slutar med ett nästa steg", async ({ page }) => {
  for (const vag of ["fotpasset", "skorontgen", "matcha", "jamfor", "studion", "provrundan", "skohyllan", "dagens-skor", "snorningen", "packa", "skovard"]) {
    await page.goto(`/sv/${vag}`);
    const lank = page.locator("section[aria-labelledby=sedan] a");
    await expect(lank, vag).toHaveCount(1);
    expect((await page.request.get((await lank.getAttribute("href"))!)).status(), vag).toBe(200);
  }
});

test("startsidan känner igen den som har varit här, och säger inget till den som är ny", async ({ page }) => {
  await page.goto("/sv");
  await expect(page.getByRole("heading", { name: "Sexton verktyg för dina fötter." })).toHaveCount(1);
  await expect(page.locator("#fortsatt")).toHaveCount(0);
  await page.evaluate((k) => localStorage.setItem("kardua.kund.v1", JSON.stringify(k)), { ...fotter, hylla: [], svep: [{ handle: "omvag", ja: true }], stad: null });
  await page.goto("/sv/skor/stovlar/pol");
  await expect.poll(() => page.evaluate(() => Object.values(sessionStorage).join())).toContain("pol");
  await page.goto("/sv");
  const del = page.locator("section[aria-labelledby=fortsatt]");
  await expect(del.getByText(/^Maja, 267 mm\. \d+ par sitter\.$/)).toBeVisible();
  await expect(del.getByRole("article")).toHaveCount(2);
  await expect(del.getByRole("article").first()).toContainText("Pöl");
});
