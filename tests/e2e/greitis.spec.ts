// Puslapių ir veiksmų greitis (TS34, TA49, N5.1): gamybinė versija (next build + next start),
// vietinė Supabase. Langas – nuo perėjimo pradžios iki matomo pagrindinio turinio < 3 s;
// veiksmas – nuo paspaudimo iki patvirtinimo pranešimo < 1 s. Laikai įrašomi į ataskaitą.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { atkurti, KELIONES, prisijungti } from "./pagalba";

test.beforeAll(atkurti);
test.afterAll(atkurti);

const ROMA = `/keliones/${KELIONES.roma}`;
const LANGO_RIBA_MS = 3_000;
const VEIKSMO_RIBA_MS = 1_000;

function irasyti(pavadinimas: string, ms: number) {
  test.info().annotations.push({ type: "Laikas", description: `${pavadinimas}: ${ms} ms` });
}

async function matuoti(pavadinimas: string, veiksmas: () => Promise<unknown>, laukti: Locator, riba: number) {
  const pradzia = Date.now();
  await veiksmas();
  await expect(laukti).toBeVisible({ timeout: riba * 3 });
  const ms = Date.now() - pradzia;
  irasyti(pavadinimas, ms);
  expect(ms, `${pavadinimas} truko ${ms} ms`).toBeLessThan(riba);
}

const LANGAI: [string, string, (p: Page) => Locator][] = [
  ["Mano kelionės", "/keliones", (p) => p.getByRole("article", { name: "Kelionė į Romą" })],
  ["Apžvalga", ROMA, (p) => p.getByRole("region", { name: "Pakviesti draugų" })],
  ["Pasiūlymai", `${ROMA}/pasiulymai`, (p) => p.getByRole("article", { name: "Koliziejus" })],
  ["Dienų planas", `${ROMA}/planas`, (p) => p.getByRole("group", { name: "1 diena" })],
  ["Išlaidos", `${ROMA}/islaidos`, (p) => p.getByRole("region", { name: "Kaip atsiskaityti" })],
  ["Pokalbis", `${ROMA}/pokalbis`, (p) => p.getByRole("log")],
];

test("TA49 Pagrindiniai langai įkeliami greičiau nei per 3 s", async ({ page }) => {
  await page.route(/tile\.openstreetmap\.org/, (r) => r.fulfill({ status: 204 }));
  await prisijungti(page, "jonas");
  for (const [pavadinimas, kelias, turinys] of LANGAI) {
    await matuoti(pavadinimas, () => page.goto(kelias), turinys(page), LANGO_RIBA_MS);
  }
});

test("TA49 Balsas ir išlaida išsaugomi greičiau nei per 1 s", async ({ page }) => {
  await page.route(/tile\.openstreetmap\.org/, (r) => r.fulfill({ status: 204 }));
  await prisijungti(page, "jonas");

  await page.goto(`${ROMA}/pasiulymai`);
  const mygtukas = page.getByRole("article", { name: "Koliziejus" }).getByRole("button", { name: "Balsuoti „už“: Koliziejus" });
  await matuoti("Balsas", () => mygtukas.click(), page.getByRole("status").filter({ hasText: "Balsas užskaitytas" }), VEIKSMO_RIBA_MS);

  await page.goto(`${ROMA}/islaidos?nauja=1`);
  const forma = page.getByRole("region", { name: "Nauja išlaida" });
  await forma.getByLabel("Suma").fill("30,00");
  await forma.getByLabel("Aprašymas").fill("Pica");
  await matuoti(
    "Išlaidos išsaugojimas",
    () => forma.getByRole("button", { name: "Išsaugoti išlaidą" }).click(),
    page.getByRole("status").filter({ hasText: "Išlaida išsaugota" }),
    VEIKSMO_RIBA_MS,
  );
});
