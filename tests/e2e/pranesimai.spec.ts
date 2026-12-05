// Pranešimai sistemoje ir el. paštu, realaus laiko atnaujinimai, priminimų užduotis (TS28, TS29, TS35).
// Laiškai tikrinami per Mailpit (vietinė Supabase pašto dėžutė) – tikrų laiškų testai nesiunčia.
import { expect, test, type Browser, type Page } from "@playwright/test";
import { admin, atkurti, KELIONES, laiskas, laiskuSkaicius, lauktiRealtime, prisijungti } from "./pagalba";
import type { PaskyrosRaktas } from "@/scripts/demo/duomenys";

test.beforeEach(atkurti);
test.afterAll(atkurti);

const ROMA = `/keliones/${KELIONES.roma}`;
const skirtukai = (page: Page) => page.getByRole("navigation", { name: "Kelionės skirtukai" }).first();
const kortele = (page: Page, pavadinimas: string) => page.getByRole("article", { name: pavadinimas });

/** Sumose prieš „€“ – nelaužomas tarpas (Intl.NumberFormat); laiškų tekstus palyginame su paprastais tarpais. */
const tarpai = (tekstas: string) => tekstas.replace(/\u00a0/g, " ");

async function kitasNarys(browser: Browser, kas: PaskyrosRaktas, kelias: string) {
  const kontekstas = await browser.newContext();
  // Žemėlapio plytelės testuose nekraunamos
  await kontekstas.route(/tile\.openstreetmap\.org/, (r) => r.fulfill({ status: 204 }));
  const page = await kontekstas.newPage();
  await prisijungti(page, kas);
  await page.goto(kelias);
  return { page, uzdaryti: () => kontekstas.close() };
}

test("TA42 Apie pasiūlymą – pranešimas sistemoje ir el. laiškas, apie žinutę – tik sistemoje", async ({ page, browser }) => {
  await prisijungti(page, "jonas");
  await page.goto(ROMA);
  await lauktiRealtime(page);
  await expect(page.getByRole("button", { name: "Pranešimai: 3 nauji" })).toBeVisible();
  // Jonas pokalbio dar neatidarė: naujos – dvi Eglės žinutės po jo žinutės
  await expect(skirtukai(page).getByRole("link", { name: /^Pokalbis\W+2 nauji$/ })).toBeVisible();

  // 1. Ona pateikia vietos pasiūlymą
  const ona = await kitasNarys(browser, "ona", `${ROMA}/pasiulymai`);
  const pradzia = new Date();
  const forma = ona.page.getByRole("region", { name: /^Naujas pasiūlym/ });
  await forma.getByLabel("Pavadinimas").fill("Trastevere");
  await forma.getByLabel("Diena").selectOption({ label: "2 diena" });
  await forma.getByRole("button", { name: "Pateikti" }).click();
  await expect(ona.page.getByRole("status").filter({ hasText: "Pasiūlymas pateiktas" })).toBeVisible();

  // Jonas: varpelis atsinaujina be perkrovimo, laiškas pašto dėžutėje
  await expect(page.getByRole("button", { name: "Pranešimai: 4 nauji" })).toBeVisible({ timeout: 2_000 });
  const gautas = await laiskas("jonas@example.com", pradzia);
  expect(gautas.Subject).toBe("Naujas pasiūlymas kelionėje „Kelionė į Romą“");
  expect(gautas.Text).toContain("Ona pasiūlė: Trastevere (2 diena).");
  expect(gautas.Text).toContain(`/keliones/${KELIONES.roma}/pasiulymai`);
  // Autorei laiško nereikia
  const onosLaiskai = await laiskuSkaicius("ona@example.com");

  // 2. Ona parašo žinutę – Jonui padidėja skirtuko skaitiklis, bet laiško nėra
  const jonoLaiskai = await laiskuSkaicius("jonas@example.com");
  await ona.page.goto(`${ROMA}/pokalbis`);
  await ona.page.getByRole("textbox", { name: "Žinutė" }).fill("Pridėjau Trastevere.");
  await ona.page.getByRole("button", { name: "Siųsti" }).click();
  await expect(ona.page.getByRole("log").getByText("Pridėjau Trastevere.")).toBeVisible();
  await expect(skirtukai(page).getByRole("link", { name: /^Pokalbis\W+3 nauji$/ })).toBeVisible({ timeout: 2_000 });
  await page.waitForTimeout(1_000);
  expect(await laiskuSkaicius("jonas@example.com")).toBe(jonoLaiskai);
  expect(await laiskuSkaicius("ona@example.com")).toBe(onosLaiskai);
  await ona.uzdaryti();
});

test("TA42 Balsavimo rezultatas ir atsiskaitymai – el. laiškais", async ({ page, browser }) => {
  // Jonas balsuoja „už“, Eglė – „prieš“: balsavo visi, 3:1 – Koliziejus priimtas
  const pradzia = new Date();
  await prisijungti(page, "jonas");
  await page.goto(`${ROMA}/pasiulymai`);
  await kortele(page, "Koliziejus").getByRole("button", { name: "Balsuoti „už“: Koliziejus" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Balsas užskaitytas" })).toBeVisible();

  const egle = await kitasNarys(browser, "egle", `${ROMA}/pasiulymai`);
  await kortele(egle.page, "Koliziejus").getByRole("button", { name: "Balsuoti „prieš“: Koliziejus" }).click();
  await expect(egle.page.getByRole("status").filter({ hasText: "„Koliziejus“ priimtas" })).toBeVisible();

  // Rezultatas – visiems nariams, ir balsavusiai paskutinei
  for (const kam of ["jonas@example.com", "ona@example.com", "tomas@example.com", "egle@example.com"]) {
    const gautas = await laiskas(kam, pradzia);
    expect(gautas.Subject, kam).toBe("Balsavimo rezultatai kelionėje „Kelionė į Romą“");
    expect(gautas.Text, kam).toContain("„Koliziejus“ priimtas ir įrašytas į dienų planą (2 diena) – už 3, prieš 1.");
  }

  // Eglė pažymi grąžinusi Onai 10,00 € – laiškas Onai
  await egle.page.goto(`${ROMA}/islaidos`);
  const pazymejimas = new Date();
  const mano = egle.page.getByRole("region", { name: "Kaip atsiskaityti" }).getByRole("listitem").filter({ hasText: "Jūs → Ona" });
  await mano.getByRole("button", { name: "Pažymėti, kad grąžinau" }).click();
  await mano.getByLabel("Grąžinta suma").fill("10,00");
  await mano.getByRole("button", { name: "Pažymėti", exact: true }).click();
  await expect(egle.page.getByRole("status").filter({ hasText: "Atsiskaitymas pažymėtas" })).toBeVisible();
  const onai = await laiskas("ona@example.com", pazymejimas);
  expect(tarpai(onai.Subject)).toBe("Eglė pažymėjo, kad grąžino 10,00 €");
  expect(onai.Text).toContain("Patvirtinkite, jei pinigus gavote, arba atmeskite, jei ne.");
  await egle.uzdaryti();

  // Jonas patvirtina Tomo 142,00 € – laiškas Tomui
  await page.goto(`${ROMA}/islaidos`);
  const patvirtinimas = new Date();
  await page.getByRole("region", { name: "Kaip atsiskaityti" }).getByRole("button", { name: "Patvirtinti" }).click();
  await page.getByRole("dialog", { name: "Patvirtinti atsiskaitymą?" }).getByRole("button", { name: "Patvirtinti" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Atsiskaitymas patvirtintas" })).toBeVisible();
  const tomui = await laiskas("tomas@example.com", patvirtinimas);
  expect(tarpai(tomui.Subject)).toBe("Atsiskaitymas patvirtintas: 142,00 €");
  expect(tarpai(tomui.Text)).toContain("Jonas patvirtino, kad gavo jūsų grąžintus 142,00 €");
});

test("TA51 Balsai ir išlaida kitoje naršyklėje atsinaujina per 2 s be perkrovimo", async ({ page, browser }) => {
  await prisijungti(page, "jonas");
  await page.goto(`${ROMA}/pasiulymai`);
  await lauktiRealtime(page);
  await page.evaluate(() => ((window as unknown as { nePerkrauta: boolean }).nePerkrauta = true));
  await expect(kortele(page, "Koliziejus")).toContainText("Už 2 · Prieš 0 · Nebalsavo 2");

  const egle = await kitasNarys(browser, "egle", `${ROMA}/pasiulymai`);
  await kortele(egle.page, "Koliziejus").getByRole("button", { name: "Balsuoti „už“: Koliziejus" }).click();
  await expect(kortele(page, "Koliziejus")).toContainText("Už 3 · Prieš 0 · Nebalsavo 1", { timeout: 2_000 });

  // Išlaida: Jonas žiūri išlaidų langą, Eglė įveda naują išlaidą
  await page.goto(`${ROMA}/islaidos`);
  await lauktiRealtime(page);
  await page.evaluate(() => ((window as unknown as { nePerkrauta: boolean }).nePerkrauta = true));
  await egle.page.goto(`${ROMA}/islaidos?nauja=1`);
  const forma = egle.page.getByRole("region", { name: "Nauja išlaida" });
  await forma.getByLabel("Suma").fill("24,00");
  await forma.getByLabel("Aprašymas").fill("Taksi į oro uostą");
  await forma.getByRole("button", { name: "Išsaugoti išlaidą" }).click();
  await expect(egle.page.getByRole("status").filter({ hasText: "Išlaida išsaugota" })).toBeVisible();

  await expect(page.getByRole("region", { name: "Išlaidos", exact: true }).getByText("Taksi į oro uostą")).toBeVisible({ timeout: 2_000 });

  // Eglė išlaidą ištrina – Jono lange ji dingsta (ištrynimo įvykis Realtime)
  await egle.page.getByRole("button", { name: "Ištrinti išlaidą „Taksi į oro uostą“" }).click();
  await egle.page.getByRole("dialog", { name: "Ištrinti išlaidą?" }).getByRole("button", { name: "Ištrinti" }).click();
  await expect(egle.page.getByRole("status").filter({ hasText: "Išlaida ištrinta" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Išlaidos", exact: true }).getByText("Taksi į oro uostą")).toHaveCount(0, { timeout: 2_000 });
  expect(await page.evaluate(() => (window as unknown as { nePerkrauta?: boolean }).nePerkrauta)).toBe(true);
  await egle.uzdaryti();
});

test("TA43 Priminimų užduotis: be rakto – 401, su raktu – laiškas tik nebalsavusiam", async ({ request }) => {
  // „Savaitgalis prie jūros“: nariai Lina, Mantas, Rūta, Agnė, Jonas. Pasiūlymas sukurtas prieš 48,5 val.
  const valanda = Math.floor(Date.now() / 3_600_000) * 3_600_000;
  const { data: p, error } = await admin
    .from("pasiulymas")
    .insert({
      kelione_id: KELIONES.jura,
      autorius_id: (await naudotojas("lina@example.com")).id,
      tipas: "vieta",
      reiksme: "Parnidžio kopa",
      diena: 1,
      sukurta: new Date(valanda - 48.5 * 3_600_000).toISOString(),
    })
    .select("id")
    .single();
  expect(error).toBeNull();
  // Balsavo visi, išskyrus Agnę
  for (const elPastas of ["lina@example.com", "mantas@example.com", "ruta@example.com", "jonas@example.com"]) {
    await admin.from("balsas").insert({ pasiulymas_id: p!.id, naudotojas_id: (await naudotojas(elPastas)).id, reiksme: "uz" });
  }
  const pries = { agne: await laiskuSkaicius("agne@example.com"), mantas: await laiskuSkaicius("mantas@example.com") };

  expect((await request.post("/api/cron/priminimai")).status()).toBe(401);
  expect((await request.post("/api/cron/priminimai", { headers: { Authorization: "Bearer neteisingas" } })).status()).toBe(401);

  const pradzia = new Date();
  const atsakymas = await request.post("/api/cron/priminimai", { headers: { Authorization: `Bearer ${process.env.CRON_SECRET}` } });
  expect(atsakymas.status()).toBe(200);
  expect((await atsakymas.json()).issiusta).toBeGreaterThanOrEqual(1);

  const agnei = await laiskas("agne@example.com", pradzia);
  expect(agnei.Subject).toBe("Priminimas: laukia jūsų balso kelionėje „Savaitgalis prie jūros“");
  expect(agnei.Text).toContain("Parnidžio kopa (1 diena)");
  expect(await laiskuSkaicius("agne@example.com")).toBe(pries.agne + 1);
  expect(await laiskuSkaicius("mantas@example.com")).toBe(pries.mantas);
});

async function naudotojas(elPastas: string) {
  const { data } = await admin.from("naudotojas").select("id").eq("el_pastas", elPastas).single();
  return data!;
}
