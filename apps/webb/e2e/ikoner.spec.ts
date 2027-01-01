import { expect, test } from "@playwright/test";

/* Ikonen i fliken, på hemskärmen och bilden i ett delat meddelande. */
test("sajten har en ikon i fliken, på hemskärmen och i ett delat meddelande", async ({ page, request }, info) => {
  test.skip(info.project.name !== "dator", "Samma filer i telefonen");
  await page.goto("/sv");
  const lankar = await page.locator('link[rel="icon"], link[rel="apple-touch-icon"]').evaluateAll((l) => l.map((x) => (x as HTMLLinkElement).href));
  expect(lankar.map((l) => new URL(l).pathname).sort()).toEqual(["/apple-icon.png", "/favicon.ico", "/icon.svg"]);
  const manifest = await (await request.get(await page.locator('link[rel="manifest"]').evaluate((l) => (l as HTMLLinkElement).href))).json() as { icons: { src: string; sizes: string }[] };
  for (const { src, sizes } of [...manifest.icons, { src: "/apple-icon.png", sizes: "180x180" }, { src: "/delning.jpg", sizes: "1200x630" }]) {
    const matt = await page.evaluate(async (s) => { const i = new Image(); i.src = s; await i.decode(); return `${i.naturalWidth}x${i.naturalHeight}`; }, src);
    expect(matt, src).toBe(sizes);
  }
});
test("loggan går att läsa upp och ryms i menyn", async ({ page }) => {
  await page.goto("/sv/skor");
  const logga = page.locator("header").getByRole("img", { name: "Kardua" }).first();
  await expect(logga).toBeVisible();
  const r = (await logga.boundingBox())!;
  expect(r.width / r.height).toBeCloseTo(1842.6 / 370.9, 1);
});
