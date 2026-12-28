import { expect, test } from "@playwright/test";

/* Bredden: varje sort ska gå att se och nå från startsidan, menyn och butiken. */
const sorter = ["Sneakers", "Stövlar", "Kängor", "Loafers", "Finskor", "Ballerinor", "Pumps", "Löpskor", "Sandaler", "Tofflor"];

test("skoväggen på startsidan leder till varje sort", async ({ page }) => {
  await page.goto("/sv");
  const vagg = page.getByRole("region", { name: "Hela skobutiken på en vägg." });
  for (const s of [...sorter, "Gummistövlar"]) await expect(vagg.getByRole("link", { name: s, exact: true }).first()).toBeVisible();
  /* På telefonen står alla sorter också i text under väggen, för där syns bara en del av den. */
  await vagg.getByRole("link", { name: "Gummistövlar" }).last().click();
  await expect(page).toHaveURL(/\/skor\/stovlar\?material=gummi/);
  await expect(page.getByRole("main").getByRole("article")).toHaveCount(1);
  await expect(page.getByRole("main").getByRole("article")).toContainText("Pöl");
});

test("en genväg efter vad man ska göra ger skor som passar", async ({ page }) => {
  await page.goto("/sv");
  await page.getByRole("navigation", { name: "Vad ska du göra?" }).getByRole("link", { name: "Löprundan" }).click();
  await expect(page).toHaveURL(/\/skor\?q=/);
  await expect(page.getByRole("main").getByRole("article").first()).toContainText("Varv");
});

test("startsidan visar åtta olika sorter, alla verktyg och vad vi lovar", async ({ page }) => {
  await page.goto("/sv");
  const kort = page.getByRole("main").getByRole("article").getByRole("link");
  const vagar = await kort.evaluateAll((l) => [...new Set(l.map((a) => (a as HTMLAnchorElement).pathname.split("/")[3]))]);
  expect(vagar).toHaveLength(8);
  await expect(page.getByRole("heading", { name: "Fjorton verktyg för dina fötter." })).toHaveCount(1);
  const lofte = page.getByRole("region", { name: "Vi är med längre än till kassan." });
  await expect(lofte.getByRole("listitem")).toHaveCount(4);
});

test("menyn visar alla sorter, med mus och tangentbord", async ({ page, isMobile }) => {
  test.skip(isMobile, "på telefonen finns sorterna i sökrutan och butiken");
  await page.goto("/sv/fraga");
  const knapp = page.getByRole("button", { name: "Visa alla sorter" });
  await knapp.focus();
  await page.keyboard.press("Enter");
  await expect(knapp).toHaveAttribute("aria-expanded", "true");
  const meny = page.getByRole("navigation", { name: "Huvudmeny" });
  for (const s of sorter) await expect(meny.getByRole("link", { name: s, exact: true })).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(meny.getByRole("link", { name: "Sneakers", exact: true })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(knapp).toHaveAttribute("aria-expanded", "false");
  await expect(knapp).toBeFocused();
  await knapp.click();
  await meny.getByRole("link", { name: "Sandaler", exact: true }).click();
  await expect(page).toHaveURL(/\/skor\/sandaler$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sandaler");
  await expect(page.getByRole("button", { name: "Visa alla sorter" })).toHaveAttribute("aria-expanded", "false");
});

test("raden med sorter i butiken visar var man är", async ({ page }) => {
  await page.goto("/sv/skor");
  const rad = page.getByRole("main").getByRole("navigation").first();
  await rad.getByRole("link", { name: "Tofflor", exact: true }).click();
  await expect(page).toHaveURL(/\/skor\/tofflor$/);
  await expect(page.getByRole("main").getByRole("navigation").first().getByRole("link", { name: "Tofflor", exact: true })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("main").getByRole("article")).toHaveCount(1);
});

/* Raden rullade tillbaka till början när sidan vaknade. Den som redan höll fingret på en sko tappade trycket. */
test("raden med sorter står kvar där kunden har dragit den när sidan vaknar", async ({ page, isMobile }) => {
  test.skip(!isMobile, "På datorn ryms hela raden.");
  let slapp = () => {};
  const vakna = new Promise<void>((r) => { slapp = r; });
  await page.route(/_next\/static\/chunks\/.*\.js/, async (r) => { await vakna; await r.continue(); });
  await page.goto("/sv/skor", { waitUntil: "commit" });
  const rad = page.getByRole("main").getByRole("navigation").first().getByRole("list");
  await expect(rad.getByRole("link", { name: "Tofflor", exact: true })).toBeAttached();
  const lage = await rad.evaluate((ul) => { ul.scrollLeft = 9999; return ul.scrollLeft; });
  expect(lage).toBeGreaterThan(100);
  slapp();
  await expect.poll(() => page.evaluate(() => Object.keys(document).some((n) => n.startsWith("__reactContainer$")))).toBe(true);
  await page.waitForLoadState("networkidle");
  expect(await rad.evaluate((ul) => ul.scrollLeft)).toBe(lage);
});
