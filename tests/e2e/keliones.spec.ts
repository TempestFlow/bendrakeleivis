// Kelionių E2E testai: „Mano kelionės“, kūrimas, apžvalga, kvietimai, rezervacijos, nariai, užbaigimas.
import { expect, test, type Page } from "@playwright/test";
import { admin, atkurti, KELIONES, laiskas, PASKYROS, prisijungti, ROMOS_KVIETIMO_KODAS, testoElPastas } from "./pagalba";

// Kiekvienas testas pradeda nuo demonstracinių duomenų (testai nepriklauso nuo tvarkos)
test.beforeEach(atkurti);
test.afterAll(atkurti);

const ROMA = `/keliones/${KELIONES.roma}`;

/** Šiandiena + n dienų Lietuvos laiku (MMMM-MM-DD). */
function poDienu(n: number): string {
  return new Date(Date.now() + n * 24 * 3600_000).toLocaleDateString("sv-SE", { timeZone: "Europe/Vilnius" });
}

const nariuKortele = (page: Page) => page.getByRole("region", { name: /^Nariai/ });

test.describe("Mano kelionės ir kūrimas", () => {
  test("TA8 Kelionė be krypties ir datų", async ({ page }) => {
    await prisijungti(page, "jonas");
    await page.getByRole("link", { name: "Nauja kelionė" }).click();
    const forma = page.getByRole("region", { name: "Nauja kelionė" });
    await forma.getByLabel("Pavadinimas *").fill("Savaitgalis Taline");
    await forma.getByRole("button", { name: "Sukurti" }).click();

    await expect(page).toHaveURL(/\/keliones\/[0-9a-f-]{36}$/);
    await expect(page.getByRole("heading", { level: 1, name: "Savaitgalis Taline" })).toBeVisible();
    await expect(page.getByText("Kelionė sukurta – nusiųskite draugams kvietimo nuorodą")).toBeVisible();
    // Iškart parodoma kvietimo nuoroda, galiojanti 7 dienas
    await expect(page.getByLabel("Kvietimo nuoroda")).toHaveValue(/\/k\/[A-Za-z0-9]{16}$/);
    await expect(page.getByText(`Kvietimas galioja 7 dienas – iki ${poDienu(7)}.`)).toBeVisible();
    // Kryptį ir datas išrinks balsuojant
    await expect(page.getByText("Kryptis: renkama · datos renkamos · 1 narys")).toBeVisible();

    const id = page.url().split("/").pop()!;
    const { data: kelione } = await admin.from("kelione").select("busena, organizatorius_id, kryptis, pradzios_data").eq("id", id).single();
    expect(kelione).toEqual({ busena: "planuojama", organizatorius_id: PASKYROS.jonas.id, kryptis: null, pradzios_data: null });
    const { data: naryste } = await admin.from("naryste").select("role").eq("kelione_id", id).single();
    expect(naryste!.role).toBe("organizatorius");

    // Pasiūlymų formoje galima siūlyti ir kryptį, ir datas
    await page.goto(`/keliones/${id}/pasiulymai`);
    const pasiulymas = page.getByRole("region", { name: /^Naujas pasiūlym/ });
    await expect(pasiulymas.getByRole("radio", { name: "Kryptis" })).toBeEnabled();
    await expect(pasiulymas.getByRole("radio", { name: "Datos" })).toBeEnabled();
    await pasiulymas.locator("label").filter({ hasText: /^Kryptis$/ }).click();
    await expect(pasiulymas.getByLabel("Miestas")).toBeVisible();
  });

  test("TA48 Kelionės pavadinimas su SQL injekcijos tekstu išsaugomas ir rodomas kaip tekstas", async ({ page }) => {
    await prisijungti(page, "jonas");
    await page.goto("/keliones?nauja=1");
    const forma = page.getByRole("region", { name: "Nauja kelionė" });
    const pavadinimas = "' OR 1=1; -- <b>Ryga</b>";
    await forma.getByLabel("Pavadinimas *").fill(pavadinimas);
    await forma.getByRole("button", { name: "Sukurti" }).click();
    await expect(page.getByRole("heading", { level: 1, name: pavadinimas })).toBeVisible();
    await expect(page.locator("b", { hasText: "Ryga" })).toHaveCount(0);
    // Užklausa nieko kito nepakeitė: Jonas mato tik savo keliones
    await page.goto("/keliones");
    await expect(page.getByRole("article", { name: pavadinimas })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Planuojamos (3)" })).toBeVisible();
  });

  test("TA9 Neteisingos datos", async ({ page }) => {
    await prisijungti(page, "jonas");
    await page.goto("/keliones?nauja=1");
    const forma = page.getByRole("region", { name: "Nauja kelionė" });
    await forma.getByLabel("Pavadinimas *").fill("Atgal laiku");
    await forma.getByLabel("Pradžios data").fill("2027-06-10");
    await forma.getByLabel("Pabaigos data").fill("2027-06-05");
    await forma.getByRole("button", { name: "Sukurti" }).click();

    await expect(forma.getByText("Pabaigos data negali būti ankstesnė už pradžios datą")).toBeVisible();
    await expect(forma.getByLabel("Pabaigos data")).toHaveAttribute("aria-invalid", "true");
    await expect(forma.getByLabel("Pavadinimas *")).toHaveValue("Atgal laiku");
    const { data } = await admin.from("kelione").select("id").eq("pavadinimas", "Atgal laiku");
    expect(data).toEqual([]);
  });

  test("TA10 Kelionių sąrašas ir apžvalga", async ({ page }) => {
    await prisijungti(page, "egle");
    // Eglė dalyvauja tik Romos kelionėje
    await expect(page.getByRole("heading", { name: "Planuojamos (1)" })).toBeVisible();
    const kortele = page.getByRole("article", { name: "Kelionė į Romą" });
    await expect(kortele).toContainText("Roma · datos renkamos");
    await expect(kortele).toContainText("4 nariai · jūs – dalyvis");
    await expect(kortele).toContainText("2 laukia jūsų balso");
    await expect(kortele).toContainText("Jūs turite grąžinti 26,00 €");
    await expect(page.getByText("Savaitgalis prie jūros")).toHaveCount(0);
    await expect(page.getByText(/Užbaigtos/)).toHaveCount(0);

    await kortele.getByRole("link", { name: "Atidaryti kelionę „Kelionė į Romą“" }).click();
    await expect(page).toHaveURL(new RegExp(`${ROMA}$`));
    await expect(page.getByText("Kryptis: Roma · datos renkamos (balsavo 3 iš 4) · 4 nariai")).toBeVisible();
    const nariai = nariuKortele(page);
    await expect(nariai.getByRole("heading", { name: "Nariai (4)" })).toBeVisible();
    for (const [vardas, balansas] of [["Jonas", "+142,00 €"], ["Ona", "+62,00 €"], ["Tomas", "−178,00 €"], ["Eglė (jūs)", "−26,00 €"]]) {
      await expect(nariai.getByRole("listitem").filter({ has: page.getByText(vardas, { exact: true }) })).toContainText(balansas);
    }
    // Dalyvis organizatoriaus veiksmų nemato
    await expect(nariai.getByRole("button")).toHaveCount(0);
    await expect(page.getByRole("region", { name: "Pakviesti draugų" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Užbaigti kelionę" })).toHaveCount(0);
    // Kas jau nuspręsta
    const nuspresta = page.getByRole("region", { name: "Kas jau nuspręsta" });
    await expect(nuspresta).toContainText("Roma 3 · Barselona 1");
    await expect(nuspresta).toContainText("2027-06-10 – 2027-06-17: 2 · 2027-07-01 – 2027-07-08: 1");
  });

  test("TA42 Varpelis, skirtukų skaitikliai ir „Reikia jūsų dėmesio“ skaičiuojami iš duomenų", async ({ page }) => {
    await prisijungti(page, "jonas");
    // Jonui: Romos datos, Koliziejus ir Tomo grąžinimas (kaip 11 ir 14 maketuose)
    await expect(page.getByRole("button", { name: "Pranešimai: 3 nauji" })).toBeVisible();
    await page.goto(ROMA);
    const demesys = page.getByRole("region", { name: /Reikia jūsų dėmesio/ });
    await expect(demesys.getByRole("listitem")).toHaveCount(3);
    await expect(demesys).toContainText("Kelionės datos – balsavimas");
    await expect(demesys).toContainText("Balsavo 3 iš 4 – laukiama jūsų balso");
    await expect(demesys).toContainText("Koliziejus – vietos pasiūlymas");
    await expect(demesys).toContainText("Siūlo Ona · dar nebalsavote");
    await expect(demesys).toContainText("Tomas pažymėjo, kad grąžino 142,00 €");
    const skirtukai = page.getByRole("navigation", { name: "Kelionės skirtukai" }).first();
    await expect(skirtukai.getByRole("link", { name: /^Pasiūlymai\W+2 nauji$/ })).toBeVisible();
    await expect(skirtukai.getByRole("link", { name: /^Išlaidos\W+1 naujas$/ })).toBeVisible();
  });
});

test.describe("Organizatoriaus veiksmai", () => {
  test("TA12 Kvietimas el. paštu", async ({ page }) => {
    const draugas = testoElPastas("draugas");
    await prisijungti(page, "jonas");
    await page.goto(ROMA);
    const kvietimas = page.getByRole("region", { name: "Pakviesti draugų" });
    await kvietimas.getByLabel("Draugo el. paštas").fill(draugas);
    await kvietimas.getByRole("button", { name: "Siųsti" }).click();
    await expect(page.getByText(`Kvietimas išsiųstas ${draugas}`)).toBeVisible();

    const gautas = await laiskas(draugas);
    expect(gautas.Subject).toBe("Jonas kviečia jus į kelionę „Kelionė į Romą“");
    expect(gautas.Text).toContain(`Kvietimas galioja iki ${poDienu(7)}.`);
    const kodas = /\/k\/([A-Za-z0-9]{16})/.exec(gautas.HTML)![1];

    const { data } = await admin.from("kvietimas").select("el_pastas, galiojimo_data").eq("kodas", kodas).single();
    expect(data!.el_pastas).toBe(draugas);
    const dienos = (new Date(data!.galiojimo_data).getTime() - Date.now()) / (24 * 3600_000);
    expect(dienos).toBeGreaterThan(6.99);
    expect(dienos).toBeLessThanOrEqual(7);

    // Jau esamo nario kviesti nereikia
    await kvietimas.getByLabel("Draugo el. paštas").fill("ona@example.com");
    await kvietimas.getByRole("button", { name: "Siųsti" }).click();
    await expect(kvietimas.getByText("Šis žmogus jau yra kelionės narys")).toBeVisible();
  });

  test("TA16 Nario šalinimas", async ({ page, browser }) => {
    await prisijungti(page, "jonas");
    await page.goto(ROMA);
    const nariai = nariuKortele(page);
    // Neatsiskaičiusių narių (Tomas −178,00 €, Eglė −26,00 €, Ona +62,00 €) šalinti negalima
    for (const vardas of ["Tomas", "Eglė", "Ona"]) {
      await expect(nariai.getByRole("button", { name: `Pašalinti narį ${vardas}` })).toBeDisabled();
    }

    // Rūta prisijungia pagal kvietimą – jos balansas 0,00 €, todėl ją pašalinti galima
    const kitas = await browser.newContext();
    const ruta = await kitas.newPage();
    await prisijungti(ruta, "ruta");
    await ruta.goto(`/k/${ROMOS_KVIETIMO_KODAS}`);
    await expect(ruta.getByRole("heading", { level: 1, name: "Kelionė į Romą" })).toBeVisible();

    await page.reload();
    await nariai.getByRole("button", { name: "Pašalinti narį Rūta" }).click();
    const langas = page.getByRole("dialog", { name: "Pašalinti narį?" });
    await expect(langas).toContainText("„Rūta“ nebematys kelionės");
    await langas.getByRole("button", { name: "Pašalinti" }).click();
    await expect(page.getByText("Narys pašalintas")).toBeVisible();
    await expect(nariai.getByRole("heading", { name: "Nariai (4)" })).toBeVisible();
    await expect(nariai.getByText("Rūta", { exact: true })).toHaveCount(0);

    const { data } = await admin.from("naryste").select("busena").eq("kelione_id", KELIONES.roma).eq("naudotojas_id", PASKYROS.ruta.id).single();
    expect(data!.busena).toBe("pasalintas");

    // Rūta kelionės nebemato
    await ruta.goto("/keliones");
    await expect(ruta.getByText("Kelionė į Romą")).toHaveCount(0);
    await ruta.goto(ROMA);
    await expect(ruta.getByRole("heading", { name: "Kelionė nerasta" })).toBeVisible();
    // ir pagal tą pačią bendrą nuorodą grįžti nebegali – tik pagal naują asmeninį kvietimą
    await ruta.goto(`/k/${ROMOS_KVIETIMO_KODAS}`);
    await expect(ruta).toHaveURL(/\/keliones(\?|$)/);
    await expect(ruta.getByText("Jūs buvote pašalintas iš šios kelionės.", { exact: false })).toBeVisible();
    await expect(ruta.getByText("Kelionė į Romą")).toHaveCount(0);
    await kitas.close();
  });

  test("TA44 Rezervacijos nuoroda", async ({ page, browser }) => {
    await prisijungti(page, "jonas");
    await page.goto(ROMA);
    const rezervacijos = page.getByRole("region", { name: "Rezervacijos" });
    await rezervacijos.getByLabel("Pavadinimas").fill("Kelionės draudimas");
    await rezervacijos.getByLabel("Nuoroda").fill("javascript:alert(1)");
    await rezervacijos.getByRole("button", { name: "Pridėti" }).click();
    await expect(rezervacijos.getByText("Įklijuokite visą nuorodą, prasidedančią https://")).toBeVisible();

    await rezervacijos.getByLabel("Nuoroda").fill("https://draudimas.lt/polisas/123");
    await rezervacijos.getByRole("button", { name: "Pridėti" }).click();
    await expect(page.getByText("Nuoroda pridėta")).toBeVisible();
    await expect(rezervacijos.getByRole("listitem").filter({ hasText: "Kelionės draudimas" })).toContainText("draudimas.lt/…");

    // Šalinimas – su patvirtinimu
    await rezervacijos.getByRole("button", { name: "Pašalinti nuorodą „Skrydis Vilnius–Roma“" }).click();
    await page.getByRole("dialog", { name: "Pašalinti nuorodą?" }).getByRole("button", { name: "Pašalinti" }).click();
    await expect(page.getByText("Nuoroda pašalinta")).toBeVisible();
    await expect(rezervacijos.getByText("Skrydis Vilnius–Roma")).toHaveCount(0);

    // Dalyvis mato nuorodą, bet pridėti ir šalinti negali
    const kitas = await browser.newContext();
    const egle = await kitas.newPage();
    await prisijungti(egle, "egle");
    await egle.goto(ROMA);
    const jos = egle.getByRole("region", { name: "Rezervacijos" });
    await expect(jos.getByRole("link", { name: "Atidaryti „Kelionės draudimas“ (atsidarys naujame lange)" })).toHaveAttribute(
      "href",
      "https://draudimas.lt/polisas/123",
    );
    await expect(jos.getByRole("button")).toHaveCount(0);
    await expect(jos.getByLabel("Nuoroda")).toHaveCount(0);
    await kitas.close();
  });

  test("TA11 Kelionės užbaigimas (TA56 – atšaukus niekas nepasikeičia)", async ({ page }) => {
    await prisijungti(page, "jonas");
    await page.goto(ROMA);
    const langas = page.getByRole("dialog", { name: "Užbaigti kelionę?" });
    // Paspaudus dar prieš React „atgaivinant“ puslapį langas neatsidaro – bandoma iš naujo
    await expect(async () => {
      await page.getByRole("button", { name: "Užbaigti kelionę" }).click();
      await expect(langas).toBeVisible({ timeout: 1000 });
    }).toPass();
    // Perspėjimas apie neapmokėtas skolas
    await expect(langas).toContainText("Liko neapmokėtų skolų: Jonas +142,00 €, Ona +62,00 €, Tomas −178,00 €, Eglė −26,00 €.");

    await langas.getByRole("button", { name: "Atšaukti" }).click();
    await expect(langas).toBeHidden();
    const { data: pries } = await admin.from("kelione").select("busena").eq("id", KELIONES.roma).single();
    expect(pries!.busena).toBe("planuojama");

    await page.getByRole("button", { name: "Užbaigti kelionę" }).click();
    await langas.getByRole("button", { name: "Užbaigti kelionę" }).click();
    await expect(page.getByRole("status").filter({ hasText: /^Atlikta: Kelionė užbaigta$/ })).toBeVisible();
    await expect(page.getByText(/Kelionė užbaigta \d{4}-\d{2}-\d{2}\. Duomenis galima tik peržiūrėti\./)).toBeVisible();

    // Liko tik peržiūra: jokių keitimo mygtukų
    await expect(page.getByRole("button", { name: "Užbaigti kelionę" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Pridėti" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^Pašalinti/ })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Pakviesti" })).toHaveCount(0);

    const { data: po } = await admin.from("kelione").select("busena, uzbaigimo_data").eq("id", KELIONES.roma).single();
    expect(po!.busena).toBe("uzbaigta");
    expect(po!.uzbaigimo_data).not.toBeNull();
  });
});

test.describe("Prieiga ir prisijungimas kodu", () => {
  test("TA45 Ne nario prieiga", async ({ page }) => {
    await prisijungti(page, "lina");
    const atsakymas = await page.goto(ROMA);
    expect(atsakymas?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "Kelionė nerasta" })).toBeVisible();
    await expect(page.getByText("Kelionė į Romą")).toHaveCount(0);
  });

  test("TA14 Prisijungimas įvedus kvietimo kodą „Mano kelionės“ lange", async ({ page }) => {
    await prisijungti(page, "lina");
    const kodas = page.getByLabel("Kvietimo kodas");
    await kodas.fill("netinkamas");
    await page.getByRole("button", { name: "Prisijungti", exact: true }).click();
    await expect(page.getByText("Įveskite 16 simbolių kvietimo kodą arba visą nuorodą")).toBeVisible();

    await kodas.fill(`http://localhost:3000/k/${ROMOS_KVIETIMO_KODAS}`);
    await page.getByRole("button", { name: "Prisijungti", exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${ROMA}$`));
    await expect(page.getByText("Prisijungėte prie kelionės")).toBeVisible();
    await expect(nariuKortele(page).getByRole("heading", { name: "Nariai (5)" })).toBeVisible();
  });
});
