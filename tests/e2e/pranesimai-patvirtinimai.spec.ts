// Pranešimai ir patvirtinimai (TS38, TA56), žemėlapis ir išorinės paslaugos sutrikimas (TS39, TA57).
import { expect, test } from "@playwright/test";
import { admin, atkurti, KELIONES, PASKYROS, prisijungti, testoElPastas } from "./pagalba";

test.beforeEach(atkurti);
test.afterAll(atkurti);

const ROMA = `/keliones/${KELIONES.roma}`;

test("TA56 Po išsaugojimo – trumpas patvirtinimas", async ({ page }) => {
  await prisijungti(page, "egle");
  await page.goto(`${ROMA}/islaidos?nauja=1`);
  const forma = page.getByRole("region", { name: "Nauja išlaida" });
  await forma.getByLabel("Suma").fill("15,00");
  await forma.getByLabel("Aprašymas").fill("Ledai");
  await forma.getByRole("button", { name: "Išsaugoti išlaidą" }).click();
  const pranesimas = page.getByRole("status").filter({ hasText: "Išlaida išsaugota" });
  await expect(pranesimas).toBeVisible();
  // Trumpas: po kelių sekundžių pats dingsta
  await expect(pranesimas).toBeHidden({ timeout: 10_000 });
});

test("TA56 Išlaidos ištrynimas: prašoma patvirtinimo, atšaukus niekas nepasikeičia", async ({ page }) => {
  await prisijungti(page, "jonas");
  await page.goto(`${ROMA}/islaidos`);
  const siuksliadeze = page.getByRole("button", { name: "Ištrinti išlaidą „Apgyvendinimas“" });
  await siuksliadeze.click();
  const langas = page.getByRole("dialog", { name: "Ištrinti išlaidą?" });
  await expect(langas).toContainText("Apgyvendinimas");
  // Fokusas – ant saugesnio „Atšaukti“
  await expect(langas.getByRole("button", { name: "Atšaukti" })).toBeFocused();
  await langas.getByRole("button", { name: "Atšaukti" }).click();
  await expect(langas).toBeHidden();
  // Fokusas grįžta į mygtuką, kuris atidarė langą
  await expect(siuksliadeze).toBeFocused();

  // Esc – tas pats, kas „Atšaukti“
  await siuksliadeze.click();
  await page.keyboard.press("Escape");
  await expect(langas).toBeHidden();

  const { count } = await admin.from("islaida").select("id", { count: "exact", head: true }).eq("kelione_id", KELIONES.roma).eq("aprasymas", "Apgyvendinimas");
  expect(count).toBe(1);
  await expect(page.getByRole("region", { name: "Išlaidos", exact: true }).getByText("Apgyvendinimas", { exact: true })).toBeVisible();
});

test("TA56 Paskyros blokavimas: prašoma patvirtinimo, atšaukus niekas nepasikeičia", async ({ page }) => {
  await prisijungti(page, "admin");
  await page.getByRole("button", { name: "Blokuoti naudotoją Mantas" }).click();
  const langas = page.getByRole("dialog", { name: "Užblokuoti paskyrą?" });
  await expect(langas).toBeVisible();
  await langas.getByRole("button", { name: "Atšaukti" }).click();
  await expect(langas).toBeHidden();
  await expect(page.getByRole("row", { name: /Mantas/ })).not.toContainText("Užblokuota");

  const { data } = await admin.from("naudotojas").select("busena, blokavimo_data").eq("id", PASKYROS.mantas.id).single();
  expect(data).toEqual({ busena: "aktyvi", blokavimo_data: null });
});

test("TA57 Žemėlapyje visada matyti „© OpenStreetMap contributors“", async ({ page }) => {
  await page.route(/tile\.openstreetmap\.org/, (r) => r.fulfill({ status: 204 }));
  await prisijungti(page, "ona");
  await page.goto(`${ROMA}/planas`);
  await expect(page.getByText("© OpenStreetMap contributors")).toBeVisible();
  await page.goto(`${ROMA}/pasiulymai`);
  await expect(page.getByText("© OpenStreetMap contributors")).toBeVisible();
});

test("TA57 Nutrūkus ryšiui – įspėjimas visuose languose, atsiradus – „Ryšys atkurtas“", async ({ page, context }) => {
  await prisijungti(page, "ona");
  // Ne tik kelionės languose: „Mano kelionės“ ir paskyros puslapis
  for (const kelias of ["/keliones", "/paskyra"]) {
    await page.goto(kelias);
    await context.setOffline(true);
    const ispejimas = page.getByRole("status").filter({ hasText: "Nėra ryšio su internetu" });
    await expect(ispejimas).toBeVisible();
    await context.setOffline(false);
    await expect(ispejimas).toBeHidden();
    await expect(page.getByRole("status").filter({ hasText: "Ryšys atkurtas – duomenys atnaujinti" })).toBeVisible();
  }
});

test.describe("El. pašto paslauga nepasiekiama", () => {
  // Antras testų serveris (playwright.config.ts): SMTP nukreiptas į uždarytą prievadą
  test.skip(Boolean(process.env.E2E_BASE_URL), "Reikia antro testų serverio su neveikiančiu SMTP");
  test.use({ baseURL: "http://localhost:3101" });

  test("TA57 Laiško išsiųsti nepavyksta, bet kvietimas sukuriamas ir sistema veikia toliau", async ({ page }) => {
    test.setTimeout(60_000);
    const draugas = testoElPastas("sutrikimas");
    await prisijungti(page, "jonas");
    await page.goto(ROMA);
    const kvietimas = page.getByRole("region", { name: "Pakviesti draugų" });
    await kvietimas.getByLabel("Draugo el. paštas").fill(draugas);
    await kvietimas.getByRole("button", { name: "Siųsti" }).click();

    // Įspėjimas (ne klaida) su nuoroda, kurią galima nusiųsti patiems
    const ispejimas = kvietimas.getByRole("status").filter({ hasText: "Kvietimas sukurtas, bet laiško išsiųsti nepavyko." });
    await expect(ispejimas).toBeVisible({ timeout: 30_000 });
    await expect(ispejimas).toContainText("Įspėjimas");
    const kodas = /\/k\/([A-Za-z0-9]{16})/.exec((await ispejimas.textContent())!)![1];
    const { data } = await admin.from("kvietimas").select("el_pastas").eq("kodas", kodas).single();
    expect(data!.el_pastas).toBe(draugas);

    // Sistema veikia toliau: galima pereiti į kitą langą ir išsaugoti išlaidą
    await page.goto(`${ROMA}/islaidos?nauja=1`);
    const forma = page.getByRole("region", { name: "Nauja išlaida" });
    await forma.getByLabel("Suma").fill("9,00");
    await forma.getByLabel("Aprašymas").fill("Kava");
    await forma.getByRole("button", { name: "Išsaugoti išlaidą" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Išlaida išsaugota" })).toBeVisible();
  });
});
