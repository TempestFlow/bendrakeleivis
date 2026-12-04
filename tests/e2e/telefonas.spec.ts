// TS37: sąsaja veikia nuo 360 px pločio ekrano (N3.2). Šiame etape tikrinami jau sukurti langai;
// kituose etapuose čia bus pridedami visi pagrindiniai langai.
import { expect, test, type Page } from "@playwright/test";
import { atkurti, KELIONES, prisijungti } from "./pagalba";

async function beHorizontalausSlinkimo(page: Page) {
  const plotis = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(plotis).toBeLessThanOrEqual(360);
}

test.describe("Telefono ekranas", () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test("TA53 Privatumo politika 360 px ekrane be horizontalaus slinkimo", async ({ page }) => {
    await page.goto("/privatumas");
    await expect(page.getByRole("heading", { level: 1, name: "Privatumo politika" })).toBeVisible();
    const plotis = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(plotis).toBeLessThanOrEqual(360);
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
});
