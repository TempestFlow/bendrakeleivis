// Išlaidų, skolų suvestinės ir atsiskaitymų E2E testai (TS19–TS23, TS36, TS37).
import { expect, test, type Page } from "@playwright/test";
import { admin, atkurti, KELIONES, PASKYROS, prisijungti } from "./pagalba";

test.beforeEach(atkurti);
test.afterAll(atkurti);

const ISLAIDOS = `/keliones/${KELIONES.roma}/islaidos`;
const sarasas = (page: Page) => page.getByRole("region", { name: "Išlaidos", exact: true });
const forma = (page: Page) => page.getByRole("region", { name: /^(Nauja išlaida|Keisti išlaidą)$/ });
const balansai = (page: Page) => page.getByRole("region", { name: "Balansai" });
const atsiskaitymai = (page: Page) => page.getByRole("region", { name: "Kaip atsiskaityti" });
const pranesimas = (page: Page, tekstas: string) => page.getByRole("status").filter({ hasText: tekstas });
/** Eilutė, prasidedanti vardu (ne „Jonas“, ieškant „Ona“). */
const pradzia = (tekstas: string) => new RegExp(`^${tekstas.replace(/[()]/g, "\\$&")}`);
/** Nario žymimasis langelis formoje; jo pavadinime – vardas ir dalis. */
const narys = (page: Page, vardas: string) => forma(page).getByRole("checkbox", { name: pradzia(vardas) });

async function islaidosDb(aprasymas: string) {
  const { data } = await admin.from("islaida").select("id, suma, islaidos_dalis(suma)").eq("kelione_id", KELIONES.roma).eq("aprasymas", aprasymas);
  return data ?? [];
}

test("TA29 Išlaida visiems nariams: po 18,00 € kiekvienam, suvestinė perskaičiuota", async ({ page }) => {
  await prisijungti(page, "jonas");
  await page.goto(ISLAIDOS);
  await sarasas(page).getByRole("link", { name: "Nauja išlaida" }).click();

  const f = forma(page);
  await f.getByLabel("Suma").fill("72,00");
  await f.getByLabel("Aprašymas").fill("Vakarienė");
  // Numatytieji: mokėjo „Jūs (Jonas)“, pažymėti visi 4 nariai, dalys rodomos iš karto
  await expect(f.getByLabel("Mokėjo")).toHaveValue(PASKYROS.jonas.id);
  await expect(f.getByText("4 iš 4 narių")).toBeVisible();
  for (const vardas of ["Jonas (jūs)", "Ona", "Tomas", "Eglė"]) {
    await expect(narys(page, vardas)).toBeChecked();
    await expect(narys(page, vardas)).toHaveAccessibleName(`${vardas} 18,00 €`);
  }
  await f.getByRole("button", { name: "Išsaugoti išlaidą" }).click();

  await expect(pranesimas(page, "Išlaida išsaugota")).toBeVisible();
  const eilute = sarasas(page).getByRole("listitem").filter({ hasText: "Vakarienė" });
  await expect(eilute).toContainText("Mokėjote jūs · dalijama 4 nariams");
  await expect(eilute).toContainText("Paskolinote 54,00 €");
  await expect(page.getByRole("region", { name: "Išlaidų suvestinė" })).toContainText("704,00 €");
  await expect(balansai(page)).toContainText("+196,00 €");

  const [islaida] = await islaidosDb("Vakarienė");
  expect(Number(islaida.suma)).toBe(72);
  expect(islaida.islaidos_dalis.map((d: { suma: number }) => Number(d.suma))).toEqual([18, 18, 18, 18]);
});

test("TA31 Neteisinga suma: 0 ir −5 neišsaugomi, klaida prie lauko", async ({ page }) => {
  await prisijungti(page, "jonas");
  await page.goto(`${ISLAIDOS}?nauja=1`);
  const f = forma(page);
  await f.getByLabel("Aprašymas").fill("Kava");
  await f.getByLabel("Mokėjo").selectOption({ label: "Ona" });
  await f.getByRole("checkbox", { name: /Tomas/ }).uncheck();

  for (const suma of ["0", "-5"]) {
    await f.getByLabel("Suma").fill(suma);
    await f.getByRole("button", { name: "Išsaugoti išlaidą" }).click();
    await expect(f.getByText("Įveskite sumą, didesnę už 0")).toBeVisible();
    await expect(f.getByLabel("Suma")).toHaveAttribute("aria-invalid", "true");
    // Įvesti duomenys lieka – ir pasirinkimai (mokėtojas, nuimtas narys)
    await expect(f.getByLabel("Aprašymas")).toHaveValue("Kava");
    await expect(f.getByLabel("Mokėjo")).toHaveValue(PASKYROS.ona.id);
    await expect(f.getByRole("checkbox", { name: /Tomas/ })).not.toBeChecked();
  }
  expect(await islaidosDb("Kava")).toEqual([]);
});

test("TA32 Išlaidos keitimas: Ona keičia savo išlaidą, Tomas keitimo mygtukų nemato", async ({ page, browser }) => {
  await prisijungti(page, "ona");
  await page.goto(ISLAIDOS);
  await sarasas(page).getByRole("link", { name: "Keisti išlaidą „Skrydžio bilietai“" }).click();
  const f = forma(page);
  await expect(f.getByLabel("Suma")).toHaveValue("240,00");
  // Pažymėti tie patys 3 nariai, kaip išlaidoje
  await expect(f.getByText("3 iš 4 narių")).toBeVisible();
  await f.getByLabel("Suma").fill("270,00");
  await expect(narys(page, "Ona (jūs)")).toHaveAccessibleName("Ona (jūs) 90,00 €");
  await expect(narys(page, "Eglė")).not.toBeChecked();
  await f.getByRole("button", { name: "Išsaugoti išlaidą" }).click();

  await expect(pranesimas(page, "Išlaida išsaugota")).toBeVisible();
  await expect(sarasas(page).getByRole("listitem").filter({ hasText: "Skrydžio bilietai" })).toContainText("270,00 €");
  await expect(balansai(page)).toContainText("+82,00 €");
  expect(Number((await islaidosDb("Skrydžio bilietai"))[0].suma)).toBe(270);

  // Tomas mato išlaidą, bet keisti ir šalinti jos negali
  const kitas = await browser.newContext();
  const tomas = await kitas.newPage();
  await prisijungti(tomas, "tomas");
  await tomas.goto(ISLAIDOS);
  await expect(sarasas(tomas).getByText("Skrydžio bilietai")).toBeVisible();
  await expect(sarasas(tomas).getByRole("link", { name: /^Keisti išlaidą/ })).toHaveCount(0);
  await expect(sarasas(tomas).getByRole("button", { name: /^Ištrinti išlaidą/ })).toHaveCount(0);
  await kitas.close();
});

test("TA32 Išlaidą įvedęs narys ją ištrina (su patvirtinimu)", async ({ page }) => {
  await prisijungti(page, "jonas");
  await page.goto(ISLAIDOS);
  await sarasas(page).getByRole("button", { name: "Ištrinti išlaidą „Apgyvendinimas“" }).click();
  const langas = page.getByRole("dialog", { name: "Ištrinti išlaidą?" });
  await expect(langas).toContainText("320,00 €");
  await langas.getByRole("button", { name: "Ištrinti" }).click();
  await expect(pranesimas(page, "Išlaida ištrinta")).toBeVisible();
  await expect(sarasas(page).getByText("Apgyvendinimas")).toHaveCount(0);
  expect(await islaidosDb("Apgyvendinimas")).toEqual([]);
});

test("TA33 Skolų suvestinė: balansai ir pervedimai pagal demonstracinius duomenis", async ({ page }) => {
  await prisijungti(page, "jonas");
  await page.goto(ISLAIDOS);

  const suvestine = page.getByRole("region", { name: "Išlaidų suvestinė" });
  for (const tekstas of ["Visos išlaidos632,00 €", "Jūs sumokėjote320,00 €", "Jūsų dalis178,00 €", "Jums turi grąžinti142,00 €"]) {
    await expect(suvestine).toContainText(tekstas);
  }

  const b = balansai(page);
  for (const [vardas, suma] of [
    ["Jonas (jūs)", "+142,00 €"],
    ["Ona", "+62,00 €"],
    ["Eglė", "−26,00 €"],
    ["Tomas", "−178,00 €"],
  ]) {
    await expect(b.getByRole("listitem").filter({ hasText: pradzia(vardas) })).toContainText(suma);
  }

  const a = atsiskaitymai(page);
  await expect(a).toContainText("3 pervedimai");
  await expect(a.getByRole("listitem").nth(0)).toContainText("Tomas → jums142,00 €");
  await expect(a.getByRole("listitem").nth(0)).toContainText("Tomas pažymėjo, kad grąžino 142,00 €. Patvirtinkite, kai gausite pinigus.");
  await expect(a.getByRole("listitem").nth(1)).toContainText("Tomas → Ona36,00 €");
  await expect(a.getByRole("listitem").nth(2)).toContainText("Eglė → Ona26,00 €");
  // Jonas niekam neskolingas – mygtuko „Pažymėti, kad grąžinau“ nemato
  await expect(a.getByRole("button", { name: "Pažymėti, kad grąžinau" })).toHaveCount(0);
});

test("TA34 Dalinis grąžinimas: 10,00 € pažymima, daugiau nei likę 16,00 € – ne", async ({ page, browser }) => {
  await prisijungti(page, "egle");
  await page.goto(ISLAIDOS);
  const a = atsiskaitymai(page);
  const mano = a.getByRole("listitem").filter({ hasText: "Jūs → Ona" });
  await expect(mano).toContainText("Ona patvirtins, kai gaus pinigus.");

  await mano.getByRole("button", { name: "Pažymėti, kad grąžinau" }).click();
  await expect(mano.getByLabel("Grąžinta suma")).toHaveValue("26,00");
  await mano.getByLabel("Grąžinta suma").fill("10,00");
  await mano.getByRole("button", { name: "Pažymėti", exact: true }).click();
  await expect(pranesimas(page, "Atsiskaitymas pažymėtas – laukia patvirtinimo")).toBeVisible();
  await expect(mano).toContainText("Laukia patvirtinimo: 10,00 €");

  await mano.getByRole("button", { name: "Pažymėti, kad grąžinau" }).click();
  await expect(mano.getByLabel("Grąžinta suma")).toHaveValue("16,00");
  await mano.getByLabel("Grąžinta suma").fill("20");
  await mano.getByRole("button", { name: "Pažymėti", exact: true }).click();
  await expect(mano.getByText("Suma negali būti didesnė nei 16,00 €")).toBeVisible();
  await expect(mano.getByLabel("Grąžinta suma")).toHaveValue("20");

  const { data } = await admin.from("atsiskaitymas").select("suma, busena").eq("moketojas_id", PASKYROS.egle.id).eq("kelione_id", KELIONES.roma);
  expect(data).toEqual([{ suma: 10, busena: "laukia" }]);

  // Onai – pranešimas: skirtuko „Išlaidos“ skaitiklis ir patvirtinimo kortelė
  const kitas = await browser.newContext();
  const ona = await kitas.newPage();
  await prisijungti(ona, "ona");
  await ona.goto(ISLAIDOS);
  await expect(atsiskaitymai(ona)).toContainText("Eglė pažymėjo, kad grąžino 10,00 €.");
  await expect(ona.getByRole("navigation", { name: "Kelionės skirtukai" }).first().getByRole("link", { name: /Išlaidos/ })).toContainText("1");
  await kitas.close();
});

test("TA35 Atsiskaitymo patvirtinimas: Tomas −36,00 €, Jonas 0,00 €", async ({ page }) => {
  await prisijungti(page, "jonas");
  await page.goto(ISLAIDOS);
  await atsiskaitymai(page).getByRole("button", { name: "Patvirtinti" }).click();
  const langas = page.getByRole("dialog", { name: "Patvirtinti atsiskaitymą?" });
  await expect(langas).toContainText("142,00 €");
  await langas.getByRole("button", { name: "Patvirtinti" }).click();

  await expect(pranesimas(page, "Atsiskaitymas patvirtintas")).toBeVisible();
  await expect(balansai(page).getByRole("listitem").filter({ hasText: "Tomas" })).toContainText("−36,00 €");
  await expect(balansai(page).getByRole("listitem").filter({ hasText: "Jonas (jūs)" })).toContainText("0,00 €");
  await expect(page.getByRole("region", { name: "Išlaidų suvestinė" })).toContainText("Jūs atsiskaitę0,00 €");
  await expect(atsiskaitymai(page)).toContainText("2 pervedimai");

  const { data } = await admin.from("atsiskaitymas").select("busena").eq("moketojas_id", PASKYROS.tomas.id).eq("kelione_id", KELIONES.roma).single();
  expect(data!.busena).toBe("patvirtintas");
});

test("TA36 Ona atmeta Eglės atsiskaitymą – skola nesikeičia; kiti atsakyti negali", async ({ page, browser }) => {
  await admin.from("atsiskaitymas").insert({ kelione_id: KELIONES.roma, moketojas_id: PASKYROS.egle.id, gavejas_id: PASKYROS.ona.id, suma: 26 });

  // Jonas (ne gavėjas) mato tik, kad laukia patvirtinimo
  const kitas = await browser.newContext();
  const jonas = await kitas.newPage();
  await prisijungti(jonas, "jonas");
  await jonas.goto(ISLAIDOS);
  const egles = atsiskaitymai(jonas).getByRole("listitem").filter({ hasText: "Eglė → Ona" });
  await expect(egles).toContainText("Laukia patvirtinimo: 26,00 €");
  await expect(egles.getByRole("button")).toHaveCount(0);
  await kitas.close();

  await prisijungti(page, "ona");
  await page.goto(ISLAIDOS);
  const eilute = atsiskaitymai(page).getByRole("listitem").filter({ hasText: "Eglė → jums" });
  await eilute.getByRole("button", { name: "Atmesti" }).click();
  await page.getByRole("dialog", { name: "Atmesti atsiskaitymą?" }).getByRole("button", { name: "Atmesti" }).click();
  await expect(pranesimas(page, "Atsiskaitymas atmestas")).toBeVisible();
  await expect(balansai(page).getByRole("listitem").filter({ hasText: "Eglė" })).toContainText("−26,00 €");

  const { data } = await admin.from("atsiskaitymas").select("busena").eq("moketojas_id", PASKYROS.egle.id).eq("kelione_id", KELIONES.roma).single();
  expect(data!.busena).toBe("atmestas");
});

test("TA52 Dvigubas „Išsaugoti“ paspaudimas sukuria tik vieną išlaidą", async ({ page }) => {
  await prisijungti(page, "jonas");
  await page.goto(`${ISLAIDOS}?nauja=1`);
  const f = forma(page);
  await f.getByLabel("Suma").fill("15,00");
  await f.getByLabel("Aprašymas").fill("Ledai");
  await f.getByRole("button", { name: "Išsaugoti išlaidą" }).dblclick();
  await expect(pranesimas(page, "Išlaida išsaugota")).toBeVisible();
  await expect(sarasas(page).getByRole("listitem").filter({ hasText: "Ledai" })).toHaveCount(1);
  expect(await islaidosDb("Ledai")).toHaveLength(1);
});

test.describe("Telefono ekranas", () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test("TA53 Išlaidos telefone: skolininko vaizdas ir nauja išlaida per „+“ (17 maketas b, c)", async ({ page }) => {
    await prisijungti(page, "egle");
    await page.goto(ISLAIDOS);
    const suvestine = page.getByRole("region", { name: "Išlaidų suvestinė" });
    await expect(suvestine.getByText("Jūs turite grąžinti").last()).toBeVisible();
    await expect(suvestine).toContainText("Visos išlaidos 632,00 € · jūsų dalis 98,00 €");
    await expect(atsiskaitymai(page).getByRole("button", { name: "Pažymėti, kad grąžinau" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);

    await page.getByRole("link", { name: "Nauja išlaida" }).click();
    const f = forma(page);
    await expect(f).toBeVisible();
    await f.getByLabel("Suma").fill("100");
    await narys(page, "Tomas").uncheck();
    await expect(f.getByText("3 iš 4 narių")).toBeVisible();
    await expect(narys(page, "Jonas")).toHaveAccessibleName("Jonas 33,34 €");
    await expect(narys(page, "Ona")).toHaveAccessibleName("Ona 33,33 €");
    await expect(narys(page, "Tomas")).toHaveAccessibleName("Tomas –");
    await expect(narys(page, "Eglė (jūs)")).toHaveAccessibleName("Eglė (jūs) 33,33 €");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  });
});
