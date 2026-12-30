import { expect, test } from "@playwright/test";
import { adressen, skorna, styr } from "./hjalp";

/* Allt ställs tillbaka efter varje test, även när det går fel. */
const vanligt = { shopify: null, konto: null, databas: null, mejl: null, ai: null, bild: null, vader: null, kvar: {} };
test.beforeEach(() => styr(vanligt));
test.afterEach(() => styr(vanligt));

test("en storlek som tar slut i korgen syns där, och kassan väntar", async ({ page, request }) => {
  const sko = (await skorna(request)).find((s) => s.storlekar.filter((x) => x.iLager).length > 3)!;
  const storlek = sko.storlekar.find((x) => x.iLager)!;
  await page.goto(`${adressen(sko)}?storlek=${storlek.eu}`);
  await page.locator("main").getByRole("button", { name: /i varukorgen/ }).first().click();
  await expect(page.getByRole("dialog").getByRole("button", { name: "Till kassan" })).toBeEnabled();
  await styr({ slutsald: storlek.variantId });
  try {
    /* Sidan vet inte om det än. Kassan säger det, i stället för att skicka kunden vidare. */
    await page.getByRole("dialog").getByRole("button", { name: "Till kassan" }).click();
    await expect(page.getByRole("dialog").getByText(/har tagit slut/)).toBeVisible();
    await expect(page.getByRole("dialog").getByText(/Slut i lager/)).toBeVisible();
    await expect(page.getByRole("dialog").getByRole("button", { name: "Till kassan" })).toBeDisabled();
    /* Att lägga i den igen går inte heller, och det som finns i korgen försvinner inte. */
    await page.getByRole("dialog").getByRole("button", { name: /^Ta bort/ }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Ångra" }).click();
    await expect(page.getByRole("dialog").getByText(/är slut och gick inte/)).toBeVisible();
  } finally { await styr({ tillbaka: storlek.variantId }); }
});

test("finns det bara två par får korgen två, och det står varför", async ({ page, request }) => {
  const sko = (await skorna(request)).find((s) => s.storlekar.some((x) => x.iLager))!;
  const storlek = sko.storlekar.find((x) => x.iLager)!;
  await styr({ kvar: { [storlek.variantId]: 2 } });
  await page.goto(`${adressen(sko)}?storlek=${storlek.eu}`);
  await page.locator("main").getByRole("button", { name: /i varukorgen/ }).first().click();
  const korg = page.getByRole("dialog");
  await korg.getByRole("button", { name: /^En till/ }).click();
  await expect(korg.locator("[aria-live=polite]").getByText("2")).toBeVisible();
  await korg.getByRole("button", { name: /^En till/ }).click();
  await expect(korg.getByText(/finns inte i lager/)).toBeVisible();
  await expect(korg.locator("[aria-live=polite]").getByText("2")).toBeVisible();
});

test("svarar inte Shopify ligger korgen kvar, och sidorna går att läsa", async ({ page, request }) => {
  const sko = (await skorna(request)).find((s) => s.storlekar.some((x) => x.iLager))!;
  await page.goto(`${adressen(sko)}?storlek=${sko.storlekar.find((x) => x.iLager)!.eu}`);
  await page.locator("main").getByRole("button", { name: /i varukorgen/ }).first().click();
  const korg = page.getByRole("dialog");
  await expect(korg.getByRole("button", { name: "Till kassan" })).toBeEnabled();
  await styr({ shopify: "nere" });
  await korg.getByRole("button", { name: "Till kassan" }).click();
  await expect(korg.getByText(/Kassan svarar inte/)).toBeVisible({ timeout: 15_000 });
  await page.goto("/sv/varukorg");
  await expect(page.locator("main").getByText(sko.namn).first()).toBeVisible();
  for (const vag of ["/sv", "/sv/skor", adressen(sko)]) expect((await request.get(vag)).status()).toBe(200);
  await styr({ shopify: null });
  await page.reload();
  await page.locator("main").getByRole("button", { name: "Till kassan" }).click();
  await expect(page.getByRole("heading", { name: "Låtsaskassan" })).toBeVisible();
});

test("svarar Shopify långsamt står det vad som händer, och korgen ser aldrig tom ut", async ({ page, request }) => {
  const sko = (await skorna(request)).find((s) => s.storlekar.some((x) => x.iLager))!;
  await page.goto(`${adressen(sko)}?storlek=${sko.storlekar.find((x) => x.iLager)!.eu}`);
  await styr({ shopify: "seg" });
  await page.locator("main").getByRole("button", { name: /i varukorgen/ }).first().click();
  const korg = page.getByRole("dialog");
  await expect(korg.getByText("Lägger i varukorgen")).toBeVisible();
  await expect(korg.getByText("Korgen är tom.")).toHaveCount(0);
  await expect(korg.getByText(sko.namn).first()).toBeVisible({ timeout: 15_000 });
  await korg.getByRole("button", { name: "Till kassan" }).click();
  await expect(korg.getByRole("button", { name: "Öppnar kassan" })).toBeDisabled();
  await styr({ shopify: null });
  await expect(page.getByRole("heading", { name: "Låtsaskassan" })).toBeVisible({ timeout: 15_000 });
});
