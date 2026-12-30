import { expect, test } from "@playwright/test";
import { adressen, loggaIn, skorna, styr } from "./hjalp";

/* Allt ställs tillbaka efter varje test, även när det går fel. */
const vanligt = { shopify: null, konto: null, databas: null, mejl: null, ai: null, bild: null, vader: null, kvar: {}, kort: false };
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

/* På telefonen kan beskedet hamna under skärmkanten. Då ser det ut som att ingenting hände. */
test.describe("beskedet syns på telefonen när något är nere", () => {
  test.use({ viewport: { width: 390, height: 760 } });

  test("Studion", async ({ page }) => {
    await page.goto("/sv/studion");
    const foto = await page.evaluate(() => { const c = document.createElement("canvas"); c.width = 900; c.height = 1200; c.getContext("2d")!.fillRect(0, 0, 900, 1200); return c.toDataURL().split(",")[1]!; });
    await page.locator('#stall input[type="file"]').setInputFiles({ name: "jag.png", mimeType: "image/png", buffer: Buffer.from(foto, "base64") });
    await page.getByRole("checkbox").check();
    await styr({ bild: "nere" });
    await page.getByRole("button", { name: "Prova skon" }).click();
    await expect(page.getByText(/Inget har dragits från dina bilder/)).toBeInViewport({ ratio: 1, timeout: 15_000 });
    await styr({ bild: null });
    await page.getByRole("button", { name: "Prova skon" }).click();
    await expect(page.getByText(/Illustration gjord med AI/)).toBeVisible({ timeout: 20_000 });
  });

  test("Ångra", async ({ page }) => {
    await page.goto("/sv/angra?order=%231002");
    await page.getByLabel("Mejladress").fill(`nere-${Date.now()}@exempel.invalid`);
    await styr({ databas: "nere", mejl: "nere" });
    await page.getByRole("button", { name: "Bekräfta att jag ångrar köpet" }).click();
    const besked = page.locator("main form [role=alert]");
    await expect(besked).toBeInViewport({ ratio: 1, timeout: 15_000 });
    /* Det kunden skrev finns kvar, så att det går att försöka igen. */
    await expect(page.getByLabel("Ordernummer")).toHaveValue("#1002");
  });

  test("Säg till när storleken finns", async ({ page, request }) => {
    const sko = (await skorna(request)).find((s) => s.storlekar.some((x) => x.iLager) && s.storlekar.some((x) => !x.iLager))!;
    await page.goto(`${adressen(sko)}?storlek=${sko.storlekar.find((x) => !x.iLager)!.eu}`);
    await page.getByRole("button", { name: /^Säg till när/ }).click();
    await page.getByLabel(/^Säg till när/).fill("nere@exempel.invalid");
    await styr({ databas: "nere", mejl: "nere" });
    await page.getByLabel(/^Säg till när/).press("Enter");
    await expect(page.locator("main form [role=alert]")).toBeInViewport({ ratio: 1, timeout: 15_000 });
  });

  test("inloggningen, på kundens språk", async ({ page }) => {
    await styr({ konto: "nere" });
    await page.goto("/api/konto/in?till=/en/account");
    await expect(page).toHaveURL(/\/en\/account\?fel=nat/);
    await expect(page.getByText("We cannot reach the account just now.").first()).toBeInViewport({ ratio: 1 });
    /* Den som avbryter kommer också tillbaka till sitt eget språk. */
    await styr({ konto: null });
    await page.request.get("/api/konto/in?till=/en/account", { maxRedirects: 0 });
    await page.goto("/api/konto/klar?error=access_denied");
    await expect(page).toHaveURL(/\/en\/account\?fel=avbruten/);
  });
});

/* Biljetten gäller en sekund i de här testerna, så att varje besök måste förnya den. */
test("är Shopify nere en stund är kunden fortfarande inloggad efteråt", async ({ page }) => {
  await styr({ kort: true });
  try {
    await loggaIn(page, "sv", `8${Date.now() % 1e7}`);
    await expect(page.getByText("Inloggad som kund@exempel.invalid")).toBeVisible();
    await page.waitForTimeout(1200);
    await styr({ konto: "nere" });
    await page.goto("/sv/konto");
    await expect(page.getByText("Kontot går inte att nå just nu.").first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Logga in" })).toHaveCount(0);
    await styr({ konto: null });
    /* Flera besök i rad. Sidan frågar på två ställen samtidigt, och biljetten går bara att förnya en gång. */
    for (let i = 0; i < 4; i++) {
      await page.reload();
      await expect(page.getByText("Inloggad som kund@exempel.invalid")).toBeVisible();
      await page.waitForTimeout(1200);
    }
  } finally { await styr({ kort: false }); }
});

test("det går att logga ut även när Shopify är nere", async ({ page }) => {
  await loggaIn(page, "sv", `8${Date.now() % 1e7}`);
  await expect(page.getByText("Inloggad som kund@exempel.invalid")).toBeVisible();
  await styr({ konto: "nere" });
  await page.getByRole("button", { name: "Logga ut" }).click();
  await expect(page.locator("main").getByRole("link", { name: "Logga in" })).toBeVisible({ timeout: 15_000 });
});
