// Paskyrų E2E testai: registracija, prisijungimas, užraktas, atkūrimas, paskyra, kvietimai.
import { expect, test } from "@playwright/test";
import {
  admin,
  atkurti,
  DEMO_SLAPTAZODIS,
  isimintiPaskyra,
  isvalyti,
  ivestiPrisijungima,
  KELIONES,
  laiskas,
  naujaPaskyra,
  PASKYROS,
  prisijungimoForma,
  prisijungti,
  registracijosForma,
  ROMOS_KVIETIMO_KODAS,
  testoElPastas,
} from "./pagalba";

test.beforeAll(atkurti);
test.afterAll(isvalyti);

test.describe("Registracija ir prisijungimas", () => {
  test("TA1 Registracija su teisingais duomenimis", async ({ page }) => {
    const elPastas = testoElPastas("registracija");
    await page.goto("/prisijungti");
    const forma = registracijosForma(page);
    await forma.getByLabel("Vardas").fill("Gintarė");
    await forma.getByLabel("El. paštas").fill(elPastas);
    await forma.getByLabel("Slaptažodis", { exact: true }).fill("12345678");
    await forma.getByLabel("Sutinku su").check();
    await forma.getByRole("button", { name: "Registruotis" }).click();

    await expect(page).toHaveURL(/\/keliones$/);
    await expect(page.getByRole("heading", { level: 1, name: "Mano kelionės" })).toBeVisible();

    const id = await isimintiPaskyra(elPastas);
    const { data } = await admin.from("naudotojas").select("vardas, busena, sistemos_role, paskutinis_prisijungimas").eq("id", id).single();
    expect(data).toMatchObject({ vardas: "Gintarė", busena: "aktyvi", sistemos_role: "naudotojas" });
    expect(data!.paskutinis_prisijungimas).not.toBeNull();
  });

  test("TA2 Registracija su užimtu el. paštu ir trumpu slaptažodžiu", async ({ page }) => {
    await page.goto("/prisijungti");
    const forma = registracijosForma(page);
    const elPastoLaukas = forma.getByLabel("El. paštas");
    await forma.getByLabel("Vardas").fill("Jonas Antras");
    await elPastoLaukas.fill("jonas@example.com");
    await forma.getByLabel("Slaptažodis", { exact: true }).fill("Slaptas123");
    await forma.getByLabel("Sutinku su").check();
    await forma.getByRole("button", { name: "Registruotis" }).click();

    // Klaida prie lauko, įvesti duomenys lieka (N4.1)
    await expect(forma.getByText("Šis el. paštas jau užregistruotas – prisijunkite arba atkurkite slaptažodį.")).toBeVisible();
    await expect(elPastoLaukas).toHaveAttribute("aria-invalid", "true");
    await expect(forma.getByLabel("Vardas")).toHaveValue("Jonas Antras");
    await expect(forma.getByLabel("Sutinku su")).toBeChecked();

    const naujas = testoElPastas("trumpas");
    await elPastoLaukas.fill(naujas);
    await forma.getByLabel("Slaptažodis", { exact: true }).fill("1234567");
    await forma.getByRole("button", { name: "Registruotis" }).click();
    await expect(forma.getByText("Slaptažodis turi būti ne trumpesnis nei 8 simboliai")).toBeVisible();
    await expect(elPastoLaukas).toHaveValue(naujas);
    await expect(page).toHaveURL(/\/prisijungti/);

    const { data } = await admin.from("naudotojas").select("id").eq("el_pastas", naujas);
    expect(data).toEqual([]);
  });

  test("TA3 Prisijungimas el. paštu", async ({ page }) => {
    const pries = new Date();
    await prisijungti(page, "jonas");
    await expect(page.getByRole("heading", { level: 1, name: "Mano kelionės" })).toBeVisible();

    const { data } = await admin.from("naudotojas").select("paskutinis_prisijungimas").eq("id", PASKYROS.jonas.id).single();
    expect(new Date(data!.paskutinis_prisijungimas!).getTime()).toBeGreaterThanOrEqual(pries.getTime() - 5_000);
  });

  test("TA4 Neteisingas slaptažodis", async ({ page }) => {
    await page.goto("/prisijungti");
    await ivestiPrisijungima(page, "jonas@example.com", "neteisingas1");
    await expect(prisijungimoForma(page).getByText("Neteisingas el. paštas arba slaptažodis")).toBeVisible();
    await expect(page).toHaveURL(/\/prisijungti/);
    // El. paštas lieka įvestas
    await expect(prisijungimoForma(page).getByLabel("El. paštas")).toHaveValue("jonas@example.com");
  });

  test("TA3 Kol „Google“ prisijungimas neįjungtas – aiškus pranešimas, ne klaida", async ({ page }) => {
    await page.goto("/prisijungti");
    await prisijungimoForma(page).getByRole("button", { name: "Prisijungti su „Google“ paskyra" }).click();
    await expect(page.getByText("Prisijungimas su „Google“ šiuo metu neveikia – prisijunkite el. paštu.")).toBeVisible();
    await expect(page).toHaveURL(/\/prisijungti$/);
  });

  test("TA47 Prisijungimo sustabdymas po 5 nesėkmingų bandymų", async ({ page }) => {
    // Testuose užraktas trunka 0,1 min. (LOGIN_LOCK_MINUTES, žr. playwright.config.ts)
    const paskyra = await naujaPaskyra("Uzraktas");
    await page.goto("/prisijungti");
    const forma = prisijungimoForma(page);

    for (let i = 1; i <= 4; i++) {
      await ivestiPrisijungima(page, paskyra.elPastas, `blogas-${i}-slaptazodis`);
      await expect(forma.getByText("Neteisingas el. paštas arba slaptažodis")).toBeVisible();
    }
    await ivestiPrisijungima(page, paskyra.elPastas, "blogas-5-slaptazodis");
    await expect(forma.getByText(/Per daug nesėkmingų bandymų\. Prisijungimas sustabdytas/)).toBeVisible();

    // Teisingas slaptažodis užrakto metu neįleidžia
    await ivestiPrisijungima(page, paskyra.elPastas, paskyra.slaptazodis);
    await expect(forma.getByText(/Prisijungimas sustabdytas/)).toBeVisible();
    await expect(page).toHaveURL(/\/prisijungti/);

    // Pasibaigus užraktui – prisijungiama, skaitiklis išvalomas
    await page.waitForTimeout(7_000);
    await ivestiPrisijungima(page, paskyra.elPastas, paskyra.slaptazodis);
    await expect(page).toHaveURL(/\/keliones$/);
    const { data } = await admin.auth.admin.getUserById(paskyra.id);
    expect(data.user?.app_metadata.nesekmingi_bandymai ?? 0).toBe(0);
    expect(data.user?.app_metadata.uzrakinta_iki ?? null).toBeNull();
  });

  test("TA4 Neprisijungęs naudotojas iš apsaugoto puslapio nukreipiamas prisijungti ir grąžinamas atgal", async ({ page }) => {
    await page.goto("/paskyra");
    await expect(page).toHaveURL(/\/prisijungti\?grizti=%2Fpaskyra/);
    await ivestiPrisijungima(page, "ona@example.com", DEMO_SLAPTAZODIS);
    await expect(page).toHaveURL(/\/paskyra$/);
  });
});

test.describe("Slaptažodžio atkūrimas ir paskyra", () => {
  test("TA40 Slaptažodžio atkūrimas", async ({ page }) => {
    const paskyra = await naujaPaskyra("Atkurimas");
    await page.goto("/prisijungti");
    await page.getByRole("link", { name: "Pamiršote slaptažodį?" }).click();
    await expect(page).toHaveURL(/\/prisijungti\/atkurti$/);
    await page.getByLabel("El. paštas").fill(paskyra.elPastas);
    await page.getByRole("button", { name: "Siųsti nuorodą" }).click();
    await expect(page.getByText("Jei tokia paskyra yra, nuorodą išsiuntėme.", { exact: false })).toBeVisible();

    // Laiškas – vietinėje Mailpit dėžutėje, lietuviškas
    const gautas = await laiskas(paskyra.elPastas);
    expect(gautas.Subject).toBe("Slaptažodžio atkūrimas – Bendrakeleivis");
    const href = gautas.HTML.match(/href="([^"]*\/auth\/patvirtinti[^"]*)"/)![1].replaceAll("&amp;", "&");
    const nuoroda = new URL(href);
    const kelias = `${nuoroda.pathname}${nuoroda.search}`;

    await page.goto(kelias);
    await expect(page).toHaveURL(/\/prisijungti\/naujas-slaptazodis/);
    await page.getByLabel("Naujas slaptažodis", { exact: true }).fill("NaujasSlapt1");
    await page.getByLabel("Pakartokite naują slaptažodį").fill("NaujasSlapt1");
    await page.getByRole("button", { name: "Išsaugoti slaptažodį" }).click();
    await expect(page).toHaveURL(/\/keliones$/);
    await expect(page.getByText("Slaptažodis pakeistas")).toBeVisible();

    // Prisijungiama nauju slaptažodžiu
    await page.context().clearCookies();
    await page.goto("/prisijungti");
    await ivestiPrisijungima(page, paskyra.elPastas, "NaujasSlapt1");
    await expect(page).toHaveURL(/\/keliones$/);

    // Ta pati nuoroda antrą kartą nebetinka
    await page.context().clearCookies();
    await page.goto(kelias);
    await expect(page).toHaveURL(/\/prisijungti\/atkurti\?klaida=nuoroda/);
    await expect(page.getByText("Nuoroda nebegalioja arba jau panaudota – paprašykite naujos.")).toBeVisible();
  });

  test("TA41 Paskyros keitimas ir ištrynimas", async ({ page }) => {
    // Naujas Romos kelionės dalyvis su viena savo išlaida (balansas 0)
    const paskyra = await naujaPaskyra("Trinamas");
    await admin.from("naryste").insert({ kelione_id: KELIONES.roma, naudotojas_id: paskyra.id, role: "dalyvis" });
    const { data: islaida } = await admin
      .from("islaida")
      .insert({ kelione_id: KELIONES.roma, mokejo_id: paskyra.id, ivede_id: paskyra.id, suma: 10, aprasymas: "Kava", data: "2026-12-04" })
      .select("id")
      .single();
    await admin.from("islaidos_dalis").insert({ islaida_id: islaida!.id, naudotojas_id: paskyra.id, suma: 10 });

    await page.goto("/prisijungti");
    await ivestiPrisijungima(page, paskyra.elPastas, paskyra.slaptazodis);
    await expect(page).toHaveURL(/\/keliones$/);
    await page.goto("/paskyra");

    // 1. Vardo keitimas
    await page.getByLabel("Vardas").fill("Naujas Vardas");
    await page.getByRole("button", { name: "Išsaugoti vardą" }).click();
    await expect(page.getByText("Vardas pakeistas")).toBeVisible();
    const { data: pakeistas } = await admin.from("naudotojas").select("vardas").eq("id", paskyra.id).single();
    expect(pakeistas!.vardas).toBe("Naujas Vardas");

    // 2. Ištrynimas su patvirtinimu
    await page.getByRole("button", { name: "Ištrinti paskyrą" }).click();
    const langas = page.getByRole("dialog", { name: "Ištrinti paskyrą?" });
    await expect(langas).toBeVisible();
    await langas.getByRole("button", { name: "Ištrinti paskyrą" }).click();
    await expect(page).toHaveURL(/\/prisijungti/);
    await expect(page.getByText("Paskyra ištrinta")).toBeVisible();

    const { data: istrinta } = await admin.from("naudotojas").select("vardas, el_pastas, busena").eq("id", paskyra.id).single();
    expect(istrinta).toEqual({ vardas: "Buvęs narys", el_pastas: null, busena: "istrinta" });
    const auth = await admin.auth.admin.getUserById(paskyra.id);
    expect(auth.data.user).toBeNull();
    // Išlaida ir narystė lieka – kitų skolų suvestinė nesikeičia
    const { data: likusi } = await admin.from("islaida").select("id").eq("id", islaida!.id);
    expect(likusi).toHaveLength(1);

    // Prisijungti nebegalima
    await ivestiPrisijungima(page, paskyra.elPastas, paskyra.slaptazodis);
    await expect(prisijungimoForma(page).getByText("Neteisingas el. paštas arba slaptažodis")).toBeVisible();

    // Kiti nariai jo įrašus mato su vardu „Buvęs narys“
    await prisijungti(page, "jonas");
    await page.goto(`/keliones/${KELIONES.roma}/islaidos`);
    const kava = page.getByRole("region", { name: "Išlaidos", exact: true }).getByRole("listitem").filter({ hasText: "Kava" });
    await expect(kava).toContainText("Mokėjo Buvęs narys");
  });

  test("TA41 Organizatorius negali ištrinti paskyros, kol kelionė neužbaigta", async ({ page }) => {
    await prisijungti(page, "jonas");
    await page.goto("/paskyra");
    await expect(page.getByRole("button", { name: "Ištrinti paskyrą" })).toBeDisabled();
    await expect(page.getByText(/Jūs organizuojate dar neužbaigtą kelionę: „Kelionė į Romą“/)).toBeVisible();
  });
});

test.describe("Kvietimai", () => {
  // TA41 pridėjo narį į Romos kelionę – narių skaičius juostoje turi būti demonstracinis (4)
  test.beforeAll(atkurti);

  test("TA14 Prisijungimas pagal kvietimą", async ({ page }) => {
    await page.goto(`/k/${ROMOS_KVIETIMO_KODAS}`);
    await expect(page.getByText("Jonas kviečia jus į kelionę „Kelionė į Romą“")).toBeVisible();
    await expect(page.getByText("(4 nariai)")).toBeVisible();

    const elPastas = testoElPastas("kviestas");
    const forma = registracijosForma(page);
    await forma.getByLabel("Vardas").fill("Kviestas");
    await forma.getByLabel("El. paštas").fill(elPastas);
    await forma.getByLabel("Slaptažodis", { exact: true }).fill("Kviestas123");
    await forma.getByLabel("Sutinku su").check();
    await forma.getByRole("button", { name: "Registruotis ir prisijungti prie kelionės" }).click();

    await expect(page).toHaveURL(new RegExp(`/keliones/${KELIONES.roma}`));
    await expect(page.getByRole("heading", { level: 1, name: "Kelionė į Romą" })).toBeVisible();

    const id = await isimintiPaskyra(elPastas);
    const { data } = await admin.from("naryste").select("role, busena").eq("kelione_id", KELIONES.roma).eq("naudotojas_id", id).single();
    expect(data).toEqual({ role: "dalyvis", busena: "aktyvi" });
  });

  test("TA15 Nebegaliojantis kvietimas", async ({ page }) => {
    await admin
      .from("kvietimas")
      .update({ galiojimo_data: new Date(Date.now() - 24 * 3600_000).toISOString() })
      .eq("kodas", ROMOS_KVIETIMO_KODAS);

    await prisijungti(page, "lina");
    await page.goto(`/k/${ROMOS_KVIETIMO_KODAS}`);
    await expect(page.getByRole("heading", { name: "Kvietimas nebegalioja" })).toBeVisible();

    const { data } = await admin.from("naryste").select("naudotojas_id").eq("kelione_id", KELIONES.roma).eq("naudotojas_id", PASKYROS.lina.id);
    expect(data).toEqual([]);

    // Neegzistuojantis kodas – tas pats pranešimas
    await page.goto("/k/AAAAAAAAAAAAAAAA");
    await expect(page.getByRole("heading", { name: "Kvietimas nebegalioja" })).toBeVisible();
    await atkurti();
  });
});
