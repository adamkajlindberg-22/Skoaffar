import { expect, test, type Page } from "@playwright/test";

/* Fråga: praktiska frågor, ärliga nej och samtal som byter ämne. Utan AI-nyckel svarar vår egen sökning. */
const tur = (page: Page) => page.locator('article[class*="tur"]');
async function fraga(page: Page, text: string) {
  const forut = await tur(page).count();
  const falt = page.locator("textarea").last();
  await falt.fill(text);
  await falt.press("Enter");
  await expect(tur(page)).toHaveCount(forut + 1);
  return tur(page).last();
}

test("Fråga svarar på praktiska frågor med vägen dit de löses", async ({ page }) => {
  await page.goto("/sv/fraga");
  const paket = await fraga(page, "Var är mitt paket?");
  await expect(paket.getByText("Följ paketet från ditt konto")).toBeVisible();
  await expect(paket.getByRole("link", { name: "Till ditt konto" })).toHaveAttribute("href", "/sv/konto");
  await expect(paket.getByText("Gäller det skor du redan har?")).toHaveCount(0);
  const storlek = await fraga(page, "Vilken storlek ska jag ta?");
  await expect(storlek.getByRole("link", { name: "Mät dina fötter" })).toBeVisible();
});

test("Fråga säger rakt ut vad vi inte har", async ({ page }) => {
  await page.goto("/sv/fraga");
  await expect((await fraga(page, "Har ni barnskor?")).getByText("Barnskor har vi inte.")).toBeVisible();
  const gra = await fraga(page, "Gråa sneakers");
  await expect(gra.getByText("Just den sorten finns inte i grått.")).toBeVisible();
  await expect(gra.getByRole("link", { name: /Kvarter/ }).first()).toBeVisible();
  const dyrt = await fraga(page, "Kängor under 1000 kronor");
  await expect(dyrt.getByText("Till det priset har vi ingen som stämmer.")).toBeVisible();
  await expect(dyrt.getByRole("link", { name: /Backe|Trapp|Stig|Grus/ }).first()).toBeVisible();
  await expect((await fraga(page, "asdf qwerty")).getByText("Det där förstod inte vår sökning.")).toBeVisible();
});

test("Fråga följer med när kunden byter ämne, och går att börja om", async ({ page }) => {
  await page.goto("/en/ask");
  await expect((await fraga(page, "White sneakers for summer")).getByRole("link", { name: /Kvarter/ }).first()).toBeVisible();
  const vinter = await fraga(page, "And boots for winter?");
  await expect(vinter.getByRole("link", { name: /Backe/ }).first()).toBeVisible();
  await expect(vinter.getByRole("link", { name: /Kvarter/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Start over" }).click();
  await expect(tur(page)).toHaveCount(0);
  await expect(page.locator("textarea").first()).toBeFocused();
});

test("butikens sökning säger när färgen inte finns", async ({ page }) => {
  await page.goto("/sv/skor?q=gröna sneakers");
  await expect(page.getByText("Just den sorten finns inte i grönt.")).toBeVisible();
});

test("piltangenterna väljer storlek", async ({ page }) => {
  await page.goto("/sv/skor/sneakers/omvag?storlek=42");
  const vald = page.getByRole("radiogroup", { name: "Storlek" }).getByRole("radio", { checked: true });
  await expect(vald).toHaveAccessibleName("42");
  await vald.focus();
  await page.keyboard.press("ArrowRight");
  await expect(vald).toHaveAccessibleName(/^43/);
  await expect(vald).toBeFocused();
});
