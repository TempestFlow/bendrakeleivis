// Paskyrų administravimo E2E testai (16 maketas).
import { expect, test } from "@playwright/test";
import { admin, atkurti, DEMO_SLAPTAZODIS, ivestiPrisijungima, PASKYROS, prisijungimoForma, prisijungti } from "./pagalba";

test.beforeAll(atkurti);
test.afterAll(atkurti);

test("TA6 Paskyrų paieška", async ({ page }) => {
  await prisijungti(page, "admin");
  await expect(page.getByRole("table", { name: "Naudotojų paskyros" })).toBeVisible();

  await page.getByRole("searchbox", { name: "Ieškoti pagal vardą ar el. paštą" }).fill("ona");
  await page.getByRole("button", { name: "Ieškoti" }).click();
  await expect(page).toHaveURL(/q=ona/);

  const eilutes = page.getByRole("table").locator("tbody tr");
  await expect(eilutes).toHaveCount(2);
  await expect(eilutes.nth(0)).toContainText("Jonas");
  await expect(eilutes.nth(0)).toContainText("jonas@example.com");
  await expect(eilutes.nth(0)).toContainText("2026-07-01");
  await expect(eilutes.nth(0)).toContainText("Aktyvi");
  await expect(eilutes.nth(1)).toContainText("Ona");
  await expect(page.getByText("Rodoma 1–2 iš 2")).toBeVisible();
});

test("TA6 Paskyrų sąrašas – tik administratoriui", async ({ page }) => {
  await prisijungti(page, "jonas");
  const atsakymas = await page.goto("/admin/paskyros");
  expect(atsakymas?.status()).toBe(404);
});

test("TA7 Paskyros blokavimas", async ({ page, browser }) => {
  await prisijungti(page, "admin");
  await page.getByRole("button", { name: "Blokuoti naudotoją Mantas" }).click();
  const langas = page.getByRole("dialog", { name: "Užblokuoti paskyrą?" });
  await expect(langas).toContainText("mantas@example.com");
  await langas.getByRole("button", { name: "Blokuoti" }).click();
  await expect(page.getByText("Paskyra užblokuota")).toBeVisible();

  const eilute = page.getByRole("row", { name: /Mantas/ });
  await expect(eilute).toContainText("Užblokuota");
  await expect(eilute.getByRole("button")).toHaveCount(0);

  const { data } = await admin.from("naudotojas").select("busena, blokavimo_data").eq("id", PASKYROS.mantas.id).single();
  expect(data!.busena).toBe("uzblokuota");
  expect(data!.blokavimo_data).not.toBeNull();

  // Mantas nebegali prisijungti ir mato priežastį
  const kitas = await browser.newContext();
  const mantas = await kitas.newPage();
  await mantas.goto("/prisijungti");
  await ivestiPrisijungima(mantas, "mantas@example.com", DEMO_SLAPTAZODIS);
  await expect(prisijungimoForma(mantas).getByText("Jūsų paskyra užblokuota – prisijungti negalima.", { exact: false })).toBeVisible();
  await expect(mantas).toHaveURL(/\/prisijungti/);
  await kitas.close();
});
