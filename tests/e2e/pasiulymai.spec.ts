// Pasiūlymų ir balsavimo E2E testai (TS11–TS15). Nominatim neliečiamas: /api/vietos atsakymai
// imituojami, OSM plytelės nekraunamos.
import { expect, test, type Page } from "@playwright/test";
import { admin, atkurti, KELIONES, prisijungti } from "./pagalba";

test.beforeEach(atkurti);
test.afterAll(atkurti);

const PASIULYMAI = `/keliones/${KELIONES.roma}/pasiulymai`;
const VIETOS = [
  { pavadinimas: "Trastevere", adresas: "Trastevere, Roma, Lazio, Italia", platuma: 41.8867, ilguma: 12.4694 },
  { pavadinimas: "Viale di Trastevere", adresas: "Viale di Trastevere, Roma", platuma: 41.8811, ilguma: 12.4707 },
  { pavadinimas: "Stazione Roma Trastevere", adresas: "Stazione Roma Trastevere", platuma: 41.8728, ilguma: 12.4688 },
];

/** Imituojama vietų paieška ir išjungiamos žemėlapio plytelės; grąžina /api/vietos užklausų skaitiklį. */
async function imituotiPaieska(page: Page) {
  const uzklausos: string[] = [];
  await page.route(/tile\.openstreetmap\.org/, (r) => r.fulfill({ status: 204 }));
  await page.route("**/api/vietos**", (r) => {
    uzklausos.push(r.request().url());
    return r.fulfill({ json: { vietos: VIETOS } });
  });
  return uzklausos;
}

const forma = (page: Page) => page.getByRole("region", { name: /^(Naujas|Keisti) pasiūlym/ });
const kortele = (page: Page, pavadinimas: string) => page.getByRole("article", { name: pavadinimas });
const pranesimas = (page: Page, tekstas: string) => page.getByRole("status").filter({ hasText: tekstas });

async function pasiulymas(reiksme: string) {
  const { data } = await admin.from("pasiulymas").select("*").eq("kelione_id", KELIONES.roma).eq("reiksme", reiksme).single();
  return data!;
}

test("TA17 Vietos pasiūlymas matomas nariams ir jiems pranešama", async ({ page, browser }) => {
  await imituotiPaieska(page);
  await prisijungti(page, "ona");
  await page.goto(PASIULYMAI);
  const f = forma(page);
  await f.getByLabel("Vietos paieška").fill("Trastevere");
  await f.getByRole("button", { name: "Ieškoti" }).click();
  await f.getByRole("radio", { name: "Trastevere, Roma, Lazio, Italia" }).check();
  await f.getByLabel("Diena").selectOption({ label: "2 diena" });
  await f.getByLabel("Komentaras").fill("Vakarienė senamiestyje");
  await f.getByRole("button", { name: "Pateikti" }).click();

  await expect(pranesimas(page, "Pasiūlymas pateiktas")).toBeVisible();
  const k = kortele(page, "Trastevere");
  await expect(k.getByText("Balsuojama")).toBeVisible();
  await expect(k.getByText("2 diena · siūlote jūs")).toBeVisible();
  await expect(k.getByText("„Vakarienė senamiestyje“")).toBeVisible();
  // Forma išvalyta kitam pasiūlymui
  await expect(f.getByLabel("Pavadinimas")).toHaveValue("");

  const p = await pasiulymas("Trastevere");
  expect(p).toMatchObject({ tipas: "vieta", busena: "balsuojama", diena: 2, platuma: 41.8867, ilguma: 12.4694, komentaras: "Vakarienė senamiestyje" });

  // Jonas mato pasiūlymą ir naują pranešimą varpelyje (buvo 3)
  const kitas = await browser.newContext();
  const jono = await kitas.newPage();
  await prisijungti(jono, "jonas");
  await expect(jono.getByRole("button", { name: "Pranešimai: 4 nauji" })).toBeVisible();
  await jono.goto(PASIULYMAI);
  await expect(kortele(jono, "Trastevere").getByText("2 diena · siūlo Ona")).toBeVisible();
  await kitas.close();

  // Tomas (jau balsavęs už visus kitus) – irgi: vienas naujas pranešimas ir balsavimo mygtukai
  const trecias = await browser.newContext();
  const tomo = await trecias.newPage();
  await prisijungti(tomo, "tomas");
  await expect(tomo.getByRole("button", { name: "Pranešimai: 1 naujas" })).toBeVisible();
  await tomo.goto(PASIULYMAI);
  await expect(kortele(tomo, "Trastevere").getByRole("button", { name: "Balsuoti „už“: Trastevere" })).toBeVisible();
  await trecias.close();
});

test("TA18 Kryptis išrinkta – jos siūlyti negalima, datas – galima", async ({ page }) => {
  await prisijungti(page, "jonas");
  await page.goto(PASIULYMAI);
  const f = forma(page);
  await expect(f.getByRole("radio", { name: "Kryptis" })).toBeDisabled();
  await expect(f.getByText("Kryptis jau išrinkta, todėl jos siūlyti nebegalima.")).toBeVisible();
  // Perjungiklio radijo mygtukai paslėpti – spaudžiama jų etiketė
  await f.locator("label").filter({ hasText: /^Datos$/ }).click();
  await expect(f.getByRole("radio", { name: "Datos" })).toBeChecked();
  await expect(f.getByLabel("Pradžios data")).toBeVisible();
  await expect(page.getByText("Kryptis: Roma", { exact: true })).toBeVisible();
  await expect(page.getByText("– išrinkta balsuojant (3 iš 4 balsų)")).toBeVisible();
});

test("TA19 Vietos paieška tik paspaudus mygtuką, vieta pažymima žemėlapyje", async ({ page, request }) => {
  const uzklausos = await imituotiPaieska(page);
  await prisijungti(page, "jonas");
  await page.goto(PASIULYMAI);
  const f = forma(page);
  await f.getByLabel("Vietos paieška").pressSequentially("Trastevere", { delay: 30 });
  await page.waitForTimeout(500);
  expect(uzklausos).toHaveLength(0);

  await f.getByRole("button", { name: "Ieškoti" }).click();
  await expect(f.getByRole("radio")).toHaveCount(3 + 3); // 3 tipai + 3 rezultatai
  expect(uzklausos).toHaveLength(1);
  expect(new URL(uzklausos[0]).searchParams.get("q")).toBe("Trastevere");

  await f.getByRole("radio", { name: "Viale di Trastevere, Roma" }).check();
  await expect(f.getByLabel("Pavadinimas")).toHaveValue("Viale di Trastevere");
  await expect(f.locator('.leaflet-marker-icon[title="Viale di Trastevere, Roma"]')).toBeVisible();
  await expect(f.getByText("OpenStreetMap contributors")).toBeVisible();

  // Neprisijungęs lankytojas paieškos maršruto naudoti negali
  const atsakymas = await request.get("/api/vietos?q=Roma");
  expect(atsakymas.status()).toBe(401);
});

test("TA20 Autorius keičia ir ištrina savo pasiūlymą; priimto keisti negalima", async ({ page }) => {
  await prisijungti(page, "jonas");
  await page.goto(PASIULYMAI);
  await kortele(page, "Vatikano muziejai").getByRole("link", { name: "Keisti pasiūlymą „Vatikano muziejai“" }).click();
  const f = forma(page);
  await expect(f.getByRole("heading", { name: "Keisti pasiūlymą" })).toBeVisible();
  await expect(f.getByLabel("Pavadinimas")).toHaveValue("Vatikano muziejai");
  await f.getByLabel("Komentaras").fill("Bilietus pirksime internetu.");
  await f.getByRole("button", { name: "Išsaugoti" }).click();
  await expect(pranesimas(page, "Pasiūlymas pakeistas")).toBeVisible();
  await expect(kortele(page, "Vatikano muziejai").getByText("„Bilietus pirksime internetu.“")).toBeVisible();

  await kortele(page, "Vatikano muziejai").getByRole("button", { name: "Šalinti pasiūlymą „Vatikano muziejai“" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Ištrinti" }).click();
  await expect(pranesimas(page, "Pasiūlymas ištrintas")).toBeVisible();
  await expect(kortele(page, "Vatikano muziejai")).toHaveCount(0);
  expect((await pasiulymas("Vatikano muziejai")).busena).toBe("istrintas");

  // Priimtas Jono pasiūlymas – be keitimo ir šalinimo mygtukų
  await page.getByRole("link", { name: "Priimti (4)" }).click();
  const navona = kortele(page, "Navonos aikštė");
  await expect(navona.getByText("Priimtas")).toBeVisible();
  await expect(navona.getByRole("link", { name: /Keisti/ })).toHaveCount(0);
  await expect(navona.getByRole("button")).toHaveCount(0);
});

test("TA21 3:1 – pasiūlymas priimamas ir įrašomas į dienų planą", async ({ page, browser }) => {
  await prisijungti(page, "jonas");
  await page.goto(PASIULYMAI);
  await kortele(page, "Koliziejus").getByRole("button", { name: "Balsuoti „už“: Koliziejus" }).click();
  await expect(pranesimas(page, "Balsas užskaitytas")).toBeVisible();
  await expect(kortele(page, "Koliziejus").getByText("Jūsų balsas: už")).toBeVisible();

  const kitas = await browser.newContext();
  const egles = await kitas.newPage();
  await prisijungti(egles, "egle");
  await egles.goto(PASIULYMAI);
  await kortele(egles, "Koliziejus").getByRole("button", { name: "Balsuoti „prieš“: Koliziejus" }).click();
  await expect(pranesimas(egles, "„Koliziejus“ priimtas ir įtrauktas į dienų planą")).toBeVisible();
  await expect(egles.getByRole("link", { name: "Priimti (5)" })).toBeVisible();
  await kitas.close();

  const p = await pasiulymas("Koliziejus");
  expect(p.busena).toBe("priimtas");
  const { data: planas } = await admin.from("dienu_plano_irasas").select("diena, eiles_nr, vieta").eq("pasiulymas_id", p.id).single();
  expect(planas).toEqual({ diena: 2, eiles_nr: 2, vieta: "Koliziejus" });
});

test("TA23 Jau balsavęs narys balsavimo mygtukų nemato", async ({ page, browser }) => {
  await prisijungti(page, "jonas");
  await page.goto(PASIULYMAI);
  const vatikanas = kortele(page, "Vatikano muziejai");
  await expect(vatikanas.getByText("Jūsų balsas: už")).toBeVisible();
  await expect(vatikanas.getByRole("button", { name: /Balsuoti/ })).toHaveCount(0);
  // Datų apklausoje balsavusi Ona radijo mygtukų ir „Balsuoti“ nemato
  const kitas = await browser.newContext();
  const onos = await kitas.newPage();
  await prisijungti(onos, "ona");
  await onos.goto(PASIULYMAI);
  const datos = onos.getByRole("region", { name: "Kelionės datos – balsavimas" });
  await expect(datos.getByText("(Jūsų balsas: už)")).toBeVisible();
  await expect(datos.getByRole("radio")).toHaveCount(0);
  await expect(datos.getByRole("button", { name: "Balsuoti" })).toHaveCount(0);
  await kitas.close();
});

test("TA24 Datų išrinkimas: 3 už pirmą, 1 už antrą", async ({ page }) => {
  await prisijungti(page, "jonas");
  await page.goto(PASIULYMAI);
  const datos = page.getByRole("region", { name: "Kelionės datos – balsavimas" });
  await datos.getByRole("radio", { name: "2027-06-10 – 2027-06-17" }).check();
  await datos.getByRole("button", { name: "Balsuoti" }).click();

  await expect(pranesimas(page, "Datos išrinktos")).toBeVisible();
  await expect(page.getByText("Kryptis: Roma · 2027-06-10 – 2027-06-17 · 4 nariai")).toBeVisible();
  await expect(page.getByText("Datos: 2027-06-10 – 2027-06-17")).toBeVisible();
  await expect(page.getByRole("link", { name: "Siūlyti kitas datas" })).toHaveCount(0);
  // Naujų datų siūlyti nebegalima
  await expect(forma(page).getByRole("radio", { name: "Datos" })).toBeDisabled();

  const { data: kelione } = await admin.from("kelione").select("pradzios_data, pabaigos_data").eq("id", KELIONES.roma).single();
  expect(kelione).toEqual({ pradzios_data: "2027-06-10", pabaigos_data: "2027-06-17" });
  expect((await pasiulymas("2027-07-01/2027-07-08")).busena).toBe("atmestas");
});

test("TA25 Lygiosios: pasirinkimą mato ir atlieka tik organizatorius", async ({ page, browser }) => {
  await prisijungti(page, "jonas");
  await page.goto(PASIULYMAI);
  const datos = page.getByRole("region", { name: "Kelionės datos – balsavimas" });
  await datos.getByRole("radio", { name: "2027-07-01 – 2027-07-08" }).check();
  await datos.getByRole("button", { name: "Balsuoti" }).click();
  await expect(pranesimas(page, "Balsas užskaitytas")).toBeVisible();
  await expect(datos.getByText("Lygiosios – pasirinkite variantą, kuris bus įrašytas į kelionę.")).toBeVisible();

  // Dalyvė Ona mato lygiąsias, bet pasirinkti negali
  const kitas = await browser.newContext();
  const onos = await kitas.newPage();
  await prisijungti(onos, "ona");
  await onos.goto(PASIULYMAI);
  const onosDatos = onos.getByRole("region", { name: "Kelionės datos – balsavimas" });
  await expect(onosDatos.getByText("Lygiosios – sprendžia organizatorius.")).toBeVisible();
  await expect(onosDatos.getByRole("button", { name: /Pasirinkti/ })).toHaveCount(0);
  await kitas.close();

  await datos.getByRole("button", { name: "Pasirinkti „2027-07-01 – 2027-07-08“" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Pasirinkti" }).click();
  await expect(pranesimas(page, "Datos išrinktos")).toBeVisible();
  await expect(page.getByText("Datos: 2027-07-01 – 2027-07-08")).toBeVisible();
  const { data: kelione } = await admin.from("kelione").select("pradzios_data, pabaigos_data").eq("id", KELIONES.roma).single();
  expect(kelione).toEqual({ pradzios_data: "2027-07-01", pabaigos_data: "2027-07-08" });
});
