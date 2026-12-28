import { expect, test } from "@playwright/test";

test("luppen visar skon på nära håll och styrs med piltangenterna", async ({ page }) => {
  await page.goto("/sv/skor/kangor/backe");
  await page.getByRole("button", { name: "Lupp" }).click();
  const lupp = page.getByRole("img", { name: /Backe genom en lupp/ });
  await expect(lupp).toBeVisible();
  await expect(lupp).not.toHaveAttribute("data-slackt", "", { timeout: 15_000 });
  await lupp.focus();
  const x = () => lupp.evaluate((e) => parseFloat(e.style.getPropertyValue("--x")));
  await page.keyboard.press("ArrowRight");
  const fore = await x();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  expect(await x()).toBeLessThan(fore);
  /* Det man pekar på ligger mitt i ringen, i samma punkt av fotot som under luppen. */
  const fel = await lupp.evaluate((e) => {
    const yta = e.getBoundingClientRect();
    const stor = e.querySelector("[data-slut] > div")!.getBoundingClientRect();
    const [px, py] = ["--x", "--y"].map((k) => parseFloat(e.style.getPropertyValue(k)) / 100) as [number, number];
    return Math.max(Math.abs((yta.left + px * yta.width - stor.left) / stor.width - px), Math.abs((yta.top + py * yta.height - stor.top) / stor.height - py));
  });
  expect(fel).toBeLessThan(0.005);
});

test("skor utan röntgenbild har foto och lupp men ingen lampa", async ({ page }) => {
  await page.goto("/sv/skor/ballerinor/torg");
  await expect(page.getByRole("button", { name: "Foto", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: "Röntgen" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Lupp" })).toBeVisible();
});

test("närbilderna står med vad de visar", async ({ page }) => {
  await page.goto("/sv/skor/sneakers/kvarter");
  const nara = page.getByRole("region", { name: "Kvarter på nära håll" });
  await expect(nara.getByRole("figure")).toHaveCount(3);
  await expect(nara.getByText("Snörena och öljetterna.")).toBeVisible();
});

test("en ensam sko i listan får sällskap av frågan", async ({ page }) => {
  await page.goto("/sv/skor/kangor");
  await expect(page.getByRole("main").getByRole("article")).toHaveCount(4);
  const ruta = page.getByRole("main").getByRole("link", { name: /Beskriv skon du letar efter/ });
  await page.goto("/sv/skor?q=svarta+sneakers+i+42");
  await expect(page.getByRole("main").getByRole("article")).toHaveCount(1);
  await expect(ruta).toBeVisible();
});

test("korgen öppnas bara i fliken där man lägger i skon", async ({ context }) => {
  const [ena, andra] = [await context.newPage(), await context.newPage()];
  await andra.goto("/sv/skor");
  await ena.goto("/sv/skor/sneakers/omvag?storlek=42");
  await ena.getByRole("button", { name: "Lägg 42 i varukorgen" }).first().click();
  await expect(ena.getByRole("dialog", { name: "Varukorg" })).toBeVisible();
  await expect(andra.getByRole("dialog", { name: "Varukorg" })).toBeHidden();
  await expect(andra.getByRole("link", { name: /Varukorg|Korg/ }).or(andra.getByRole("button", { name: /Varukorg|Korg/ })).first()).toContainText("1");
});

test("storleken man valt följer med till nästa färg", async ({ page }) => {
  await page.goto("/sv/skor/sneakers/omvag");
  await page.getByRole("radio", { name: "43", exact: true }).first().click();
  await page.getByRole("navigation", { name: "Andra färger" }).getByRole("link", { name: "Kvarter" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Kvarter" })).toBeVisible();
  await expect(page.getByRole("radio", { name: "43", exact: true }).first()).toBeChecked();
  await expect(page.getByRole("button", { name: "Lägg 43 i varukorgen" }).first()).toBeVisible();
});
