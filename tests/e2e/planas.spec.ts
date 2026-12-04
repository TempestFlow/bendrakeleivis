// Dienų plano E2E testai (TS16–TS18). OSM plytelės nekraunamos.
import { expect, test, type Page } from "@playwright/test";
import { admin, atkurti, KELIONES, PASKYROS, prisijungti } from "./pagalba";

test.beforeEach(async ({ page }) => {
  await atkurti();
  await page.route(/tile\.openstreetmap\.org/, (r) => r.fulfill({ status: 204 }));
});
test.afterAll(atkurti);

const PLANAS = `/keliones/${KELIONES.roma}/planas`;
const diena = (page: Page, n: number) => page.getByRole("group", { name: `${n} diena` });
const pranesimas = (page: Page, tekstas: string) => page.getByRole("status").filter({ hasText: tekstas });

/** Veiklų pavadinimai dienos sąraše jų tvarka. */
async function veiklos(page: Page, n: number) {
  return diena(page, n).getByRole("listitem").evaluateAll((li) => li.map((x) => x.getAttribute("aria-label")));
}

/** Plano įrašai DB: [vieta, diena, laikas] pagal dieną ir eilę. */
async function planasDb() {
  const { data } = await admin.from("dienu_plano_irasas").select("vieta, diena, laikas").eq("kelione_id", KELIONES.roma).order("diena").order("eiles_nr");
  return data!.map((x) => [x.vieta, x.diena, x.laikas]);
}

test("TA26 Priimtas pasiūlymas atsiranda dienos gale ir žemėlapyje su tuo pačiu numeriu", async ({ page }) => {
  // „Trastevere“ 2 dienai: trys „už“ jau yra, ketvirtą balsą atiduoda Jonas
  const { data: p } = await admin
    .from("pasiulymas")
    .insert({ kelione_id: KELIONES.roma, autorius_id: PASKYROS.ona.id, tipas: "vieta", reiksme: "Trastevere", diena: 2, platuma: 41.8867, ilguma: 12.4694 })
    .select("id")
    .single();
  await admin.from("balsas").insert(
    [PASKYROS.ona.id, PASKYROS.tomas.id, PASKYROS.egle.id].map((id) => ({ pasiulymas_id: p!.id, naudotojas_id: id, reiksme: "uz" })),
  );

  await prisijungti(page, "jonas");
  await page.goto(`/keliones/${KELIONES.roma}/pasiulymai`);
  await page.getByRole("article", { name: "Trastevere" }).getByRole("button", { name: "Balsuoti „už“: Trastevere" }).click();
  await expect(pranesimas(page, "„Trastevere“ priimtas ir įtrauktas į dienų planą")).toBeVisible();

  await page.getByRole("link", { name: "Dienų planas" }).first().click();
  await expect(diena(page, 2).getByText("2 veiklos")).toBeVisible();
  expect(await veiklos(page, 2)).toEqual(["Panteonas", "Trastevere"]);
  await expect(diena(page, 2).getByRole("listitem", { name: "Trastevere" })).toContainText("2");
  await expect(page.locator('.leaflet-marker-icon[title="Trastevere"]')).toHaveText("2");
});

test("TA27 Dalyvis mato vienos dienos planą ir žemėlapį", async ({ page }) => {
  await prisijungti(page, "tomas");
  await page.goto(PLANAS);
  await page.getByRole("link", { name: "1 diena", exact: true }).click();
  await expect(page).toHaveURL(/\?diena=1$/);
  expect(await veiklos(page, 1)).toEqual(["Trevi fontanas", "Ispaniški laiptai", "Navonos aikštė"]);
  await expect(page.getByText("Panteonas")).toHaveCount(0);
  // Žemėlapyje tos pačios vietos sunumeruotos ir sujungtos viena linija
  const zymekliai = page.locator(".leaflet-marker-icon");
  await expect(zymekliai).toHaveCount(3);
  await expect(page.locator('.leaflet-marker-icon[title="Trevi fontanas"]')).toHaveText("1");
  await expect(page.locator('.leaflet-marker-icon[title="Navonos aikštė"]')).toHaveText("3");
  await expect(page.locator(".leaflet-overlay-pane path")).toHaveCount(1);
  await expect(page.getByText("OpenStreetMap contributors")).toBeVisible();
  // Dalyviui keitimo valdiklių nėra
  await expect(page.getByRole("button", { name: /^(Tempti|Keisti|Ištrinti) „/ })).toHaveCount(0);
});

test("TA28 Organizatorius tempia, keičia dieną ir laiką, šalina; dalyvis mato pakeitimus", async ({ page, browser }) => {
  await prisijungti(page, "jonas");
  await page.goto(PLANAS);

  // Tempimas pele: „Ispaniški laiptai“ virš „Trevi fontanas“
  const laiptai = page.getByRole("button", { name: "Tempti „Ispaniški laiptai“" });
  const trevi = page.getByRole("button", { name: "Tempti „Trevi fontanas“" });
  const is = (await laiptai.boundingBox())!;
  const i = (await trevi.boundingBox())!;
  await page.mouse.move(is.x + is.width / 2, is.y + is.height / 2);
  await page.mouse.down();
  await page.mouse.move(is.x + is.width / 2, is.y - 10, { steps: 8 });
  await page.mouse.move(i.x + i.width / 2, i.y + 2, { steps: 8 });
  await page.mouse.up();
  await expect(pranesimas(page, "Planas išsaugotas")).toBeVisible();
  expect(await veiklos(page, 1)).toEqual(["Ispaniški laiptai", "Trevi fontanas", "Navonos aikštė"]);

  // Navonos aikštė → 3 diena, 10:00
  await page.getByRole("button", { name: "Keisti „Navonos aikštė“" }).click();
  await page.getByLabel("Diena", { exact: true }).selectOption({ label: "3 diena" });
  await page.getByLabel("Laikas", { exact: true }).fill("10:00");
  await page.getByRole("button", { name: "Išsaugoti" }).click();
  await expect(diena(page, 3).getByRole("listitem", { name: "Navonos aikštė" })).toContainText("10:00");

  // Trevi fontanas ištrinamas (su patvirtinimu)
  await page.getByRole("button", { name: "Ištrinti „Trevi fontanas“" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Ištrinti" }).click();
  await expect(pranesimas(page, "Veikla pašalinta")).toBeVisible();
  await expect(page.getByRole("listitem", { name: "Trevi fontanas" })).toHaveCount(0);

  expect(await planasDb()).toEqual([
    ["Ispaniški laiptai", 1, "11:00:00"],
    ["Panteonas", 2, "10:00:00"],
    ["Navonos aikštė", 3, "10:00:00"],
  ]);

  // Dalyvis mato pakeitimus, bet keitimo mygtukų neturi
  const kitas = await browser.newContext();
  const tomo = await kitas.newPage();
  await prisijungti(tomo, "tomas");
  await tomo.goto(PLANAS);
  expect(await veiklos(tomo, 3)).toEqual(["Navonos aikštė"]);
  await expect(tomo.getByRole("button", { name: /^(Tempti|Keisti|Ištrinti) „/ })).toHaveCount(0);
  await kitas.close();
});

test("TA28 Tvarka keičiama klaviatūra ir mygtukais „Aukštyn“/„Žemyn“", async ({ page }) => {
  await prisijungti(page, "jonas");
  await page.goto(PLANAS);
  // Klaviatūra: Tarpas – paimti, ↓ – perkelti, Tarpas – padėti
  await page.getByRole("button", { name: "Tempti „Trevi fontanas“" }).focus();
  // Tarp klavišų – trumpa pauzė: biblioteka perskaičiuoja padėtis kito kadro metu
  await page.keyboard.press("Space");
  await page.waitForTimeout(200);
  await page.keyboard.press("ArrowDown");
  await page.waitForTimeout(200);
  await page.keyboard.press("Space");
  await expect(pranesimas(page, "Planas išsaugotas")).toBeVisible();
  expect(await veiklos(page, 1)).toEqual(["Ispaniški laiptai", "Trevi fontanas", "Navonos aikštė"]);

  // Be tempimo (WCAG 2.2 SC 2.5.7): „Navonos aikštė“ aukštyn
  await page.getByRole("button", { name: "Keisti „Navonos aikštė“" }).click();
  await page.getByRole("button", { name: "Perkelti „Navonos aikštė“ aukštyn" }).click();
  await expect.poll(() => veiklos(page, 1)).toEqual(["Ispaniški laiptai", "Navonos aikštė", "Trevi fontanas"]);
  await expect.poll(planasDb).toEqual([
    ["Ispaniški laiptai", 1, "11:00:00"],
    ["Navonos aikštė", 1, "15:00:00"],
    ["Trevi fontanas", 1, "09:00:00"],
    ["Panteonas", 2, "10:00:00"],
  ]);
});
