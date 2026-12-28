import { expect, test } from "@playwright/test";

const dag = (i: number) => { const d = new Date(); d.setDate(d.getDate() - i); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const par = (id: string, handle: string, namn: string, burna: string[], over = {}) => ({ id, handle, namn, bild: `/bilder/${handle}-fri.webp`, form: "lag", eu: 42, pris: 1200, material: "lader", vader: ["torrt"], underlag: ["gata"], burna, forut: 0, vardad: null, paVag: false, tillagd: dag(200), svar: null, ...over });
const kund = (hylla: object[]) => ({ personer: [], aktiv: null, hylla, svep: [] });

test("Matcha byter färg på byxorna, väljer sko och säger varför", async ({ page }) => {
  await page.goto("/sv/matcha?farg=svart");
  await expect(page.getByRole("heading", { name: "Skor till svart" })).toBeVisible();
  await expect(page.getByText("Vit till svart.")).toBeVisible();
  await page.getByRole("radio", { name: "Marinblått" }).click();
  await expect(page).toHaveURL(/farg=marin/);
  await expect(page.getByRole("img", { name: "Någon vid ett bord i marinblå byxor och konjaksfärgade sneakers" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Varmt mot kallt" })).toBeVisible();
  await expect(page.getByText("Marinblå skor till marinblått.")).toBeVisible();
  /* Väljer man skon själv ligger valet kvar när färgen byts, och domen blir ärlig. */
  await page.getByRole("radiogroup", { name: "Skon i fotot" }).getByRole("radio", { name: "Marinblå" }).click();
  await expect(page.getByText("Marinblå till marinblått. Det hade vi hoppat över.")).toBeVisible();
  await page.getByRole("radio", { name: "Marinblått" }).press("ArrowRight");
  await expect(page.getByRole("radio", { name: "Jeansblått" })).toBeFocused();
  await expect(page.getByRole("heading", { name: "Skor till jeansblått" })).toBeVisible();
  await page.getByRole("radio", { name: "Uppklätt" }).click();
  await expect(page.getByRole("link", { name: /Foajé/ })).toBeVisible();
  await expect(page.locator("main a[href*='/skor/sneakers/']")).toHaveCount(0);
});

test("Matcha läser färgen ur ett foto utan att skicka det någonstans", async ({ page }) => {
  await page.goto("/sv/matcha");
  await page.getByRole("button", { name: "Fota plagget" }).click();
  const png = await page.evaluate(() => {
    const c = document.createElement("canvas"); c.width = 900; c.height = 600;
    const g = c.getContext("2d")!; g.fillStyle = "#702236"; g.fillRect(0, 0, 450, 600); g.fillStyle = "#5D6443"; g.fillRect(450, 0, 450, 600);
    return c.toDataURL("image/png").split(",")[1]!;
  });
  const skickat: string[] = [];
  page.on("request", (r) => { if (r.method() !== "GET") skickat.push(r.url()); });
  await page.locator("dialog input[type=file]").setInputFiles({ name: "kjol.png", mimeType: "image/png", buffer: Buffer.from(png, "base64") });
  const duk = page.getByRole("application");
  await expect(duk).toBeVisible();
  const ruta = (await duk.boundingBox())!;
  await page.mouse.click(ruta.x + ruta.width * 0.2, ruta.y + ruta.height * 0.5);
  await expect(page.getByText("Vi läser det som vinrött.")).toBeVisible();
  for (let i = 0; i < 12; i++) await duk.press("ArrowRight");
  await expect(page.getByText("Vi läser det som grönt.")).toBeVisible();
  await page.getByRole("button", { name: "Använd färgen" }).click();
  await expect(page.getByRole("radio", { name: "Färgen ur ditt foto" })).toBeChecked();
  await expect(page.getByRole("heading", { name: "Skor till grönt" })).toBeVisible();
  expect(skickat).toEqual([]);
});

test("Matcha visar först paren man redan har", async ({ page }) => {
  await page.addInitScript((v) => localStorage.setItem("kardua.kund.v1", JSON.stringify(v)), kund([par("a", "omvag", "Mina bruna", [dag(1)]), par("b", "kaj", "Blå", [])]));
  await page.goto("/sv/matcha?farg=marin");
  const har = page.locator("section", { has: page.getByRole("heading", { name: "Du har redan ett par som går till" }) }).last();
  await expect(har.getByText("Mina bruna")).toBeVisible();
  await expect(har.getByText("Blå", { exact: true })).toHaveCount(0);
});

test("Fråga skiljer på plagget och skon", async ({ page }) => {
  await page.goto("/sv/fraga?q=" + encodeURIComponent("Skor till marinblå kostym"));
  await expect(page.locator("ol li").first()).toContainText("går till marinblått", { ignoreCase: true });
  await expect(page.locator("ol")).not.toContainText("Kaj");
  await page.getByRole("link", { name: "Se skorna till marinblått i ett foto" }).click();
  await expect(page).toHaveURL(/matcha\?farg=marin/);
});

test("Ditt skoår räknar ur hyllan och går att spara", async ({ page }) => {
  await page.addInitScript((v) => localStorage.setItem("kardua.kund.v1", JSON.stringify(v)), kund([par("a", "omvag", "Omväg", [0, 1, 2, 3, 4, 5].map(dag)), par("b", "torg", "Torg", [], { tillagd: dag(90) })]));
  await page.goto("/sv/skohyllan");
  await page.getByRole("button", { name: "Se året" }).click();
  const ruta = page.getByRole("dialog", { name: "Ditt skoår" });
  await expect(ruta.getByText("6 dagar")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(ruta.getByText("6 gånger")).toBeVisible();
  await ruta.getByRole("button", { name: "Nästa" }).click();
  await expect(ruta.getByText("200 kr")).toBeVisible();
  await ruta.getByRole("button", { name: "Nästa" }).click();
  await expect(ruta.getByText("90 dagar")).toBeVisible();
  const [fil] = await Promise.all([page.waitForEvent("download"), ruta.getByRole("button", { name: "Spara som bild" }).click()]);
  expect(fil.suggestedFilename()).toBe("kardua-skoar.jpg");
});

test("skorna man nyss tittade på finns kvar tills fliken stängs", async ({ page }) => {
  await page.goto("/sv/skor/kangor/backe");
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem("kardua.senast.v1"))).toContain("backe");
  await page.goto("/sv/skor/loafers/foaje");
  await expect(page.locator("section", { has: page.getByRole("heading", { name: "Du tittade nyss på" }) }).getByRole("link", { name: /Backe/ })).toBeVisible();
  await page.getByRole("button", { name: "Sök" }).first().click();
  await expect(page.getByRole("dialog").getByRole("link", { name: /Foajé/ })).toBeVisible();
});
