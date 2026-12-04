// TS37: sąsaja veikia nuo 360 px pločio ekrano (N3.2). Šiame etape tikrinami jau sukurti langai;
// kituose etapuose čia bus pridedami visi pagrindiniai langai.
import { expect, test } from "@playwright/test";

test.describe("Telefono ekranas", () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test("TA53 Privatumo politika 360 px ekrane be horizontalaus slinkimo", async ({ page }) => {
    await page.goto("/privatumas");
    await expect(page.getByRole("heading", { level: 1, name: "Privatumo politika" })).toBeVisible();
    const plotis = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(plotis).toBeLessThanOrEqual(360);
    await expect(page.locator("html")).toHaveAttribute("lang", "lt");
  });
});
