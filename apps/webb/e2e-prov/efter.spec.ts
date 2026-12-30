import { expect, test } from "@playwright/test";
import { adressen, felen, mejlTill, shopify, skorna, styr } from "./hjalp";

/* Efter köpet, och efter ett nej: ångra, reklamera, säga till när storleken finns, och Shopify som hör av sig. */
const adress = (namn: string) => `${namn}-${test.info().project.name}-${Date.now()}@exempel.invalid`;

test("ångra ett av flera par ger ett kvitto med tid, ordernummer och vad det gäller", async ({ page }) => {
  const fel = felen(page), epost = adress("angra");
  await page.goto("/sv/angra?order=%231002");
  await expect(page.getByLabel("Ordernummer")).toHaveValue("#1002");
  await page.getByLabel("Mejladress").fill(epost);
  await page.getByLabel(/^Vilka skor/).fill("De svarta kängorna i 42 & <b>ett</b> par till");
  await page.getByRole("button", { name: "Bekräfta att jag ångrar köpet" }).click();
  await expect(page.getByRole("heading", { name: "Du har ångrat köpet." })).toBeVisible();
  await expect(page.getByText("De svarta kängorna i 42")).toBeVisible();
  const [m] = await mejlTill(epost);
  expect(m!.subject).toBe("Du har ångrat köpet #1002");
  for (const s of ["Ordernummer: #1002", "Gäller: De svarta kängorna i 42", "Mottaget: "]) expect(m!.text).toContain(s);
  expect(m!.html).toContain("&lt;b&gt;ett&lt;/b&gt;");
  await page.getByRole("button", { name: "För liten" }).click();
  await expect(page.getByRole("link", { name: "Se vilken storlek som hade suttit" })).toBeVisible();
  expect(fel).toEqual([]);
});

test("kvittot på engelska är på engelska, och gäller hela köpet när inget annat sägs", async ({ page }) => {
  const epost = adress("withdraw");
  await page.goto("/en/withdraw");
  await page.getByLabel("Order number").fill("1003");
  await page.getByLabel("E-mail").fill(epost);
  await page.getByRole("button", { name: "Confirm that I withdraw" }).click();
  await expect(page.getByRole("heading", { name: "You have withdrawn from the purchase." })).toBeVisible();
  const [m] = await mejlTill(epost);
  expect(m!.text).toContain("Applies to: The whole purchase");
  expect(m!.text).not.toMatch(/[åäö]/);
});

test("reklamationen är lätt att hitta och säger vad man ska göra", async ({ page }) => {
  await page.goto("/sv");
  await page.getByRole("contentinfo").getByRole("link", { name: "Reklamation" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Fel på skorna? Vi löser det.");
  await expect(page.getByText("Provbolaget AB")).toBeVisible();
  await page.locator("#sa").getByRole("link", { name: "kundservice" }).click();
  await expect(page.getByRole("link", { name: "hej@prov.invalid" }).first()).toBeVisible();
});

test("säg till när storleken finns: ett mejl när den kommer tillbaka, och sedan inget mer", async ({ page, request }) => {
  const fel = felen(page), epost = adress("vantar");
  /* Var sin sko för dator och mobil, så att proven inte rör varandras lager. */
  const slut = (await skorna(request)).filter((s) => !s.handle.includes("--") && s.storlekar.some((x) => x.iLager) && s.storlekar.some((x) => !x.iLager));
  const sko = slut.at(test.info().project.name === "mobil" ? -4 : -9)!, storlek = sko.storlekar.find((x) => !x.iLager)!;
  await page.goto(`${adressen(sko)}?storlek=${storlek.eu}`);
  await page.getByRole("button", { name: /^Säg till när/ }).click();
  await page.getByLabel(/^Säg till när/).fill("inte en adress");
  await page.getByRole("button", { name: "Säg till mig" }).click();
  await expect(page.getByText("Skriv en mejladress")).toBeVisible();
  await page.getByLabel(/^Säg till när/).fill(epost);
  await page.getByRole("button", { name: "Säg till mig" }).click();
  await expect(page.getByText(`Vi mejlar ${epost}`)).toBeVisible();
  /* Något annat ändras på skon. Då händer inget. */
  expect((await shopify(request, "products/update", { handle: sko.handle })).status()).toBe(200);
  expect(await mejlTill(epost)).toHaveLength(0);
  await styr({ tillbaka: storlek.variantId });
  expect((await shopify(request, "products/update", { handle: sko.handle })).status()).toBe(200);
  const [m] = await mejlTill(epost);
  expect(m!.subject).toContain(sko.namn.slice(0, 20));
  expect(m!.text).toContain(`http://localhost:3105${adressen(sko)}?storlek=${storlek.eu}`);
  /* Shopify skickar ofta samma sak flera gånger. */
  await shopify(request, "products/update", { handle: sko.handle });
  expect(await mejlTill(epost)).toHaveLength(1);
  await page.goto(m!.text.match(/http:\S+/)![0]);
  await expect(page.getByRole("button", { name: /^Lägg .* i varukorgen/ }).first()).toBeEnabled();
  expect(fel).toEqual([]);
});

test("en sko som tar slut syns direkt när Shopify hör av sig, och ett falskt meddelande gör ingenting", async ({ page, request }) => {
  const sko = (await skorna(request)).filter((s) => !s.handle.includes("--") && s.storlekar.filter((x) => x.iLager).length > 3).at(test.info().project.name === "mobil" ? -14 : -19)!;
  const storlek = sko.storlekar.find((x) => x.iLager)!, knapp = page.getByRole("button", { name: /^Lägg .* i varukorgen/ }).first();
  await page.goto(`${adressen(sko)}?storlek=${storlek.eu}`);
  await expect(knapp).toBeEnabled();
  await styr({ slutsald: storlek.variantId });
  expect((await shopify(request, "products/update", { handle: sko.handle }, "fel hemlighet")).status()).toBe(401);
  expect((await shopify(request, "products/update", { handle: sko.handle })).status()).toBe(200);
  await expect(async () => { await page.reload(); await expect(page.getByRole("button", { name: /slut$/ }).first()).toBeDisabled({ timeout: 1500 }); }).toPass({ timeout: 12_000 });
  await styr({ tillbaka: storlek.variantId });
  await shopify(request, "products/update", { handle: sko.handle });
});
