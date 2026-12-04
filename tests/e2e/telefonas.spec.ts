// TS37, TA53: sąsaja veikia nuo 360 px pločio ekrano (N3.2) be horizontalaus slinkimo,
// skirtukai – apatinė juosta, paspaudžiami elementai ne mažesni nei 44 × 44 px (N14.4).
import { expect, test, type Page } from "@playwright/test";
import { atkurti, KELIONES, perMaziElementai, prisijungti, ROMOS_KVIETIMO_KODAS } from "./pagalba";

/** Nėra horizontalaus slinkimo ir visi paspaudžiami elementai ≥ 44 × 44 px. */
async function beHorizontalausSlinkimo(page: Page) {
  const plotis = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(plotis).toBeLessThanOrEqual(360);
  expect(await perMaziElementai(page), "Paspaudžiami elementai, mažesni nei 44 × 44 px").toEqual([]);
}

/** Paslinkus iki apačios apvalus „+“ neuždengia paskutinio lango turinio. */
async function apvalusNeuzdengia(page: Page, etikete: string) {
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const plusas = await page.getByRole("link", { name: etikete, exact: true }).last().boundingBox();
  const turinioApacia = await page.evaluate(() => {
    const lapai = [...document.querySelectorAll<HTMLElement>("#turinys *")].filter(
      (el) => el.children.length === 0 && !el.closest(".fixed") && el.getBoundingClientRect().height > 0,
    );
    return Math.max(...lapai.map((el) => el.getBoundingClientRect().bottom));
  });
  expect(turinioApacia).toBeLessThanOrEqual(plusas!.y);
}

test.describe("Telefono ekranas", () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test("TA53 Privatumo politika 360 px ekrane be horizontalaus slinkimo", async ({ page }) => {
    await page.goto("/privatumas");
    await expect(page.getByRole("heading", { level: 1, name: "Privatumo politika" })).toBeVisible();
    await beHorizontalausSlinkimo(page);
    await expect(page.locator("html")).toHaveAttribute("lang", "lt");
  });

  test("TA53 Prisijungimas, „Mano kelionės“, nauja kelionė ir apžvalga 360 px ekrane", async ({ page }) => {
    await atkurti();
    await page.goto("/prisijungti");
    await beHorizontalausSlinkimo(page);
    await prisijungti(page, "jonas");
    await beHorizontalausSlinkimo(page);
    // Telefone pagrindinis veiksmas – apvalus „+“
    await page.getByRole("link", { name: "Nauja kelionė" }).click();
    await expect(page.getByRole("region", { name: "Nauja kelionė" })).toBeVisible();
    await beHorizontalausSlinkimo(page);
    await page.goto(`/keliones/${KELIONES.roma}`);
    // Skirtukai – apatinė juosta
    await expect(page.getByRole("navigation", { name: "Kelionės skirtukai" }).last()).toBeVisible();
    await beHorizontalausSlinkimo(page);
  });

  test("TA53 Pasiūlymai 360 px ekrane: forma atsidaro per „+“", async ({ page }) => {
    await atkurti();
    await page.route(/tile\.openstreetmap\.org/, (r) => r.fulfill({ status: 204 }));
    await prisijungti(page, "jonas");
    await page.goto(`/keliones/${KELIONES.roma}/pasiulymai`);
    await expect(page.getByRole("region", { name: "Kelionės datos – balsavimas" })).toBeVisible();
    // Telefone forma paslėpta, kol nepaspaudžiamas „+“
    await expect(page.getByRole("region", { name: "Naujas pasiūlymas" })).toBeHidden();
    await beHorizontalausSlinkimo(page);
    await apvalusNeuzdengia(page, "Naujas pasiūlymas");
    await page.getByRole("link", { name: "Naujas pasiūlymas" }).click();
    await expect(page.getByRole("region", { name: "Naujas pasiūlymas" })).toBeVisible();
    await beHorizontalausSlinkimo(page);
  });

  test("TA53 Dienų planas 360 px ekrane", async ({ page }) => {
    await atkurti();
    await page.route(/tile\.openstreetmap\.org/, (r) => r.fulfill({ status: 204 }));
    await prisijungti(page, "jonas");
    await page.goto(`/keliones/${KELIONES.roma}/planas`);
    await expect(page.getByRole("group", { name: "1 diena" })).toBeVisible();
    await beHorizontalausSlinkimo(page);
  });

  test("TA53 Pokalbis 360 px ekrane: žinutės, laukas ir „Siųsti“ telpa, ilgas žodis nelaužo išdėstymo", async ({ page }) => {
    await atkurti();
    await prisijungti(page, "egle");
    await page.goto(`/keliones/${KELIONES.roma}/pokalbis`);
    await expect(page.getByRole("log")).toContainText("Aš už liepos datas – birželį dirbu.");
    await page.getByRole("textbox", { name: "Žinutė" }).fill("Ilgas" + "a".repeat(200));
    await page.getByRole("button", { name: "Siųsti" }).click();
    await expect(page.getByRole("log")).toContainText("Ilgasaaaa");
    await expect(page.getByRole("navigation", { name: "Kelionės skirtukai" }).last()).toBeVisible();
    await beHorizontalausSlinkimo(page);
  });

  test("TA53 Išlaidos 360 px ekrane: skolininko vaizdas ir nauja išlaida kaip 17 makete", async ({ page }) => {
    await atkurti();
    await prisijungti(page, "egle");
    await page.goto(`/keliones/${KELIONES.roma}/islaidos`);
    await expect(page.getByRole("region", { name: "Kaip atsiskaityti" })).toContainText("Jūs → Ona");
    await beHorizontalausSlinkimo(page);
    await apvalusNeuzdengia(page, "Nauja išlaida");
    await page.getByRole("link", { name: "Nauja išlaida" }).last().click();
    const forma = page.getByRole("region", { name: "Nauja išlaida" });
    await expect(forma).toBeVisible();
    await expect(forma.getByText("Dalijama lygiai tarp")).toBeVisible();
    // „× Nauja išlaida · Išsaugoti“ – vienoje eilutėje, kaip 17 makete
    const antraste = await forma.getByRole("heading", { name: "Nauja išlaida" }).boundingBox();
    expect(antraste!.height).toBeLessThan(40);
    await beHorizontalausSlinkimo(page);
  });

  test("TA53 Paskyra, kvietimas ir paskyrų administravimas 360 px ekrane", async ({ page }) => {
    await atkurti();
    await page.goto(`/k/${ROMOS_KVIETIMO_KODAS}`);
    await expect(page.getByText(/kviečia jus į kelionę/)).toBeVisible();
    await beHorizontalausSlinkimo(page);
    await prisijungti(page, "tomas");
    await page.goto("/paskyra");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await beHorizontalausSlinkimo(page);
    await page.context().clearCookies();
    await prisijungti(page, "admin");
    await expect(page.getByRole("table")).toBeVisible();
    await beHorizontalausSlinkimo(page);
  });
});
