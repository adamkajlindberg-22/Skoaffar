import { expect, test, type Page } from "@playwright/test";

const person = (id: string, namn: string, mm: number, bredd: number) => ({ id, namn, par: { vanster: { langd: mm, fel: 1, bredd }, hoger: { langd: mm, fel: 1, bredd }, metod: "linjal" }, uppdaterad: "2026-05-01T10:00:00.000Z" });
const jag = person("a", "Du", 261, 98);
const med = (page: Page, personer: unknown[], aktiv = "a") => page.addInitScript((k) => { if (!localStorage.getItem("kardua.kund.v1")) localStorage.setItem("kardua.kund.v1", k); }, JSON.stringify({ personer, aktiv, hylla: [], svep: [], stad: null }));

test("en väns mått sparas utan att ta över butiken", async ({ page }) => {
  await med(page, [jag]);
  await page.goto("/sv/fotpasset#matt?n=Lisa&v=238&h=239");
  await page.getByRole("button", { name: "Spara måtten" }).click();
  await expect(page.getByText("Dina egna gäller fortfarande")).toBeVisible();
  await expect(page.getByRole("radio", { name: "Du" })).toBeChecked();
  await page.getByRole("link", { name: "Se skor till Lisa" }).click();
  await expect(page).toHaveURL(/\/sv\/skor/);
  await expect(page.getByRole("button", { name: "Sitter på Lisa" })).toBeVisible();
  await page.getByLabel("Vems fötter?").selectOption({ label: "Du" });
  await expect(page.getByRole("button", { name: "Sitter på mig" })).toBeVisible();
});

test("på skosidan följer storleken med när man byter fötter", async ({ page }) => {
  await med(page, [jag, person("b", "Lisa", 285, 104)]);
  await page.goto("/sv/skor/sneakers/omvag");
  await expect(page.getByRole("radio", { name: "41", exact: true })).toBeChecked();
  await page.getByLabel("Vems fötter?").selectOption({ label: "Lisa" });
  await expect(page.getByRole("radio", { name: "41", exact: true })).not.toBeChecked();
  await expect(page.getByRole("button", { name: /Lägg 4[45] i varukorgen/ }).first()).toBeVisible();
});

test("egna mått går före storleken i en delad länk, annars gäller avsändarens", async ({ page, browser }) => {
  await med(page, [jag]);
  await page.goto("/sv/skor/sneakers/omvag?delad=44");
  await expect(page.getByText("Den som skickade länken hade valt 44.")).toBeVisible();
  await expect(page.getByRole("radio", { name: "41", exact: true })).toBeChecked();
  const ny = await (await browser.newContext({ locale: "sv-SE" })).newPage();
  await ny.goto(new URL("/sv/skor/sneakers/omvag?delad=44", page.url()).href);
  await expect(ny.getByRole("radio", { name: "44", exact: true })).toBeChecked();
  await expect(ny.getByText(/^Exempel, en fot på 267 mm: 44/)).toBeVisible();
  await ny.context().close();
});

test("startsidan och skosidan säger samma sak om en bred fot, och en bredare sko föreslås", async ({ page }) => {
  await med(page, [person("a", "Du", 261, 106)]);
  await page.goto("/sv");
  await expect(page.getByRole("heading", { name: /41 är smalare än foten/ })).toBeAttached();
  await page.goto("/sv/skor/sneakers/omvag");
  await expect(page.getByText(/^41 är smalare än foten/)).toBeVisible();
  await page.getByRole("link", { name: "Kvarter i 41" }).click();
  await expect(page.getByText(/^41 sitter\./)).toBeVisible();
});

test("valda filter syns, går att ta bort ett i taget, och storleken följer med till skon", async ({ page }) => {
  await page.goto("/sv/skor?storlek=41&kategori=sneakers");
  const valda = page.getByRole("list", { name: "Valda filter" });
  await expect(valda.getByRole("button")).toHaveCount(2);
  await valda.getByRole("button", { name: "Ta bort Sneakers" }).click();
  await expect(page).not.toHaveURL(/kategori/);
  await expect(valda.getByRole("button")).toHaveCount(1);
  await page.getByRole("link", { name: /Omväg/ }).first().click();
  await expect(page.getByRole("radio", { name: "41", exact: true })).toBeChecked();
});

test("sökrutan säger när inget stämmer på allt och visar den närmaste skon", async ({ page }) => {
  await page.goto("/sv/skor");
  await page.getByRole("button", { name: "Sök", exact: true }).first().click();
  const ruta = page.getByRole("dialog", { name: "Sök" });
  await ruta.getByRole("searchbox").fill("stövlar för regn, storlek 41, bred fot, under 700");
  await expect(ruta.getByText("Vi har ingen sko som stämmer på allt.")).toBeVisible();
  await expect(ruta.getByRole("link", { name: /Pöl/ })).toBeVisible();
  await ruta.getByRole("searchbox").fill("damsneakers");
  await expect(ruta.getByText("Vi delar inte in skorna i dam och herr.")).toBeVisible();
  await expect(ruta.getByRole("link", { name: /Omväg/ })).toBeVisible();
});

test("Fråga svarar på det butiken får höra varje dag", async ({ page }) => {
  await page.goto("/sv/fraga");
  for (const [fraga, svar] of [["Min fot är 26 cm, vilken storlek ska jag ha?", /En fot på 260 mm brukar ha 41/], ["Kan jag byta om de är för små?", /Provrundan säger vilken/], ["När kommer skorna?", /Leveransdagen står på varje sko/], ["Har ni damskor?", /inte in skorna i dam och herr/], ["Tack!", /Varsågod/]] as const) {
    await page.getByRole("textbox").last().fill(fraga);
    await page.getByRole("button", { name: "Fråga", exact: true }).last().click();
    await expect(page.getByText(svar).last()).toBeVisible();
  }
});

test("en egen sko på hyllan: allt som saknas sägs på en gång", async ({ page }) => {
  await page.goto("/sv/skohyllan");
  await page.getByRole("button", { name: "Lägg till skor" }).first().click();
  const ruta = page.getByRole("dialog");
  await ruta.getByRole("button", { name: "Ställ på hyllan" }).click();
  await expect(ruta.getByRole("alert")).toHaveCount(2);
});

test("ångra i varukorgen ger tillbaka alla par", async ({ page }) => {
  await page.goto("/sv/skor/sneakers/omvag?storlek=41");
  const lagg = page.getByRole("button", { name: "Lägg 41 i varukorgen" }).first();
  await lagg.click();
  const korg = page.getByRole("dialog", { name: "Varukorg" });
  await expect(korg).toBeVisible();
  await korg.getByRole("button", { name: /^En till/ }).click();
  await expect(korg.getByText("2", { exact: true })).toBeVisible();
  await korg.getByRole("button", { name: /Ta bort/ }).click();
  await expect(korg.getByText("2", { exact: true })).toHaveCount(0);
  await korg.getByRole("button", { name: /Ångra/ }).click();
  await expect(korg.getByText("2", { exact: true })).toBeVisible();
});

test("rubrikerna nämner den vars fötter man har valt", async ({ page }) => {
  await med(page, [jag, person("b", "Lisa", 255, 96)], "b");
  await page.goto("/sv/jamfor?a=omvag&b=kvarter");
  await expect(page.getByRole("heading", { name: /på Lisa\.$/ })).toBeVisible();
  await page.goto("/sv");
  await expect(page.getByRole("link", { name: /^Sitter på Lisa, / })).toHaveCount(1);
});
