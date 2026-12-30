import { expect, test } from "@playwright/test";
import { adressen, felen, loggaIn, skorna, TJANSTER } from "./hjalp";

test("från skon till kassan, på svenska och engelska", async ({ page, request }) => {
  const fel = felen(page);
  for (const sprak of ["sv", "en"] as const) {
    const sko = (await skorna(request, sprak)).find((s) => s.bilder.vitt && s.storlekar.filter((x) => x.iLager).length > 2)!;
    const eu = sko.storlekar.find((s) => s.iLager)!.eu;
    await page.goto(`${adressen(sko, sprak)}?${sprak === "sv" ? "storlek" : "storlek"}=${eu}`);
    await page.locator("main").getByRole("button", { name: sprak === "sv" ? /i varukorgen/ : /to cart|to the cart|to your cart/i }).first().click();
    const korg = page.getByRole("dialog");
    await expect(korg.getByText(sko.namn).first()).toBeVisible();
    await expect(korg.locator("li img").first()).toBeVisible();
    await korg.getByRole("button", { name: sprak === "sv" ? "Till kassan" : /checkout/i }).click();
    await expect(page.getByRole("heading", { name: "Låtsaskassan" })).toBeVisible();
    await expect(page.locator("#sprak")).toHaveText(sprak);
    await expect(page.locator("#kund")).toHaveText("gäst");
    await page.context().clearCookies();
  }
  expect(fel).toEqual([]);
});

test("ett betalt köp ställer skorna på hyllan, och tacksidan säger när de kommer", async ({ page, request }) => {
  const sko = (await skorna(request)).find((s) => s.storlekar.some((x) => x.iLager && x.matt))!;
  const eu = sko.storlekar.find((x) => x.iLager && x.matt)!;
  await page.goto(`${adressen(sko)}?storlek=${eu.eu}`);
  await page.locator("main").getByRole("button", { name: /i varukorgen/ }).first().click();
  await page.getByRole("dialog").getByRole("button", { name: "Till kassan" }).click();
  const korg = await page.locator("#korg").textContent();
  await page.goto(`${TJANSTER}/kassa/${korg}?betala=${encodeURIComponent("http://localhost:3105/sv/tack")}`);
  await expect(page.getByRole("heading", { name: "Knutet och klart." })).toBeVisible();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("kardua.kund.v1") ?? "{}").hylla?.length)).toBe(1);
  const paHyllan = await page.evaluate(() => JSON.parse(localStorage.getItem("kardua.kund.v1")!).hylla[0]);
  expect(paHyllan).toMatchObject({ handle: sko.handle, eu: eu.eu, paVag: true, inre: eu.matt!.inreLangd, typ: sko.typ });
  /* Samma köp ställs inte dit två gånger. */
  await page.reload();
  await expect(page.getByRole("heading", { name: "Knutet och klart." })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("kardua.kund.v1")!).hylla.length)).toBe(1);
});

test("en tömd korg är inte ett köp", async ({ page, request }) => {
  const sko = (await skorna(request)).find((s) => s.storlekar.some((x) => x.iLager))!;
  await page.goto(`${adressen(sko)}?storlek=${sko.storlekar.find((x) => x.iLager)!.eu}`);
  await page.locator("main").getByRole("button", { name: /i varukorgen/ }).first().click();
  await page.getByRole("dialog").getByRole("button", { name: "Till kassan" }).click();
  await expect(page.getByRole("heading", { name: "Låtsaskassan" })).toBeVisible();
  await page.goto("/sv/varukorg");
  await page.locator("main").getByRole("button", { name: /^Ta bort/ }).click();
  await expect(page.locator("main").getByText("Korgen är tom.")).toBeVisible();
  await page.goto("/sv/tack");
  await expect(page.getByRole("heading", { name: "Inget köp här." })).toBeVisible();
});

test("den som är inloggad är det i kassan också, men inte nästa person vid datorn", async ({ page, request }) => {
  const sko = (await skorna(request)).find((s) => s.storlekar.some((x) => x.iLager))!;
  await loggaIn(page);
  await page.goto(`${adressen(sko)}?storlek=${sko.storlekar.find((x) => x.iLager)!.eu}`);
  await page.locator("main").getByRole("button", { name: /i varukorgen/ }).first().click();
  await page.getByRole("dialog").getByRole("button", { name: "Till kassan" }).click();
  await expect(page.locator("#kund")).toHaveText("inloggad");
  await page.context().clearCookies({ name: "kardua_konto" });
  await page.goto("/sv/varukorg");
  await page.locator("main").getByRole("button", { name: "Till kassan" }).click();
  await expect(page.locator("#kund")).toHaveText("gäst");
});
