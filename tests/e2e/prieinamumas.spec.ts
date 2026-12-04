// Prieinamumas (TS37, TA54): automatinė WCAG 2.2 AA patikra „axe“ pagrindiniuose languose
// (kompiuterio ir telefono pločiu) ir išlaidos įvedimas vien klaviatūra.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { admin, atkurti, KELIONES, prisijungti, ROMOS_KVIETIMO_KODAS } from "./pagalba";
import type { PaskyrosRaktas } from "@/scripts/demo/duomenys";

test.beforeAll(atkurti);
test.afterAll(atkurti);

const ROMA = `/keliones/${KELIONES.roma}`;

/** Paleidžia „axe“ ir, jei yra pažeidimų, parodo juos aiškiai (taisyklė, elementai, paaiškinimas). */
async function bePazeidimu(page: Page, pavadinimas: string) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    // Žemėlapio plytelės testuose nekraunamos – tikriname tik savo sąsają
    .exclude(".leaflet-tile-pane")
    .analyze();
  const aprasas = violations.map(
    (v) => `${v.id} (${v.impact}): ${v.help}\n` + v.nodes.map((n) => `   ${n.target.join(" ")} – ${n.failureSummary?.split("\n")[1]?.trim()}`).join("\n"),
  );
  expect(aprasas, `${pavadinimas}:\n${aprasas.join("\n")}`).toEqual([]);
}

const LANGAI: { pavadinimas: string; kas: PaskyrosRaktas | null; kelias: string; laukti: (page: Page) => Promise<void> }[] = [
  { pavadinimas: "Prisijungimas", kas: null, kelias: "/prisijungti", laukti: (p) => expect(p.getByRole("region", { name: "Registracija" })).toBeVisible() },
  { pavadinimas: "Kvietimas", kas: null, kelias: `/k/${ROMOS_KVIETIMO_KODAS}`, laukti: (p) => expect(p.getByText(/kviečia jus į kelionę/)).toBeVisible() },
  { pavadinimas: "Privatumo politika", kas: null, kelias: "/privatumas", laukti: (p) => expect(p.getByRole("heading", { level: 1 })).toBeVisible() },
  { pavadinimas: "Mano kelionės", kas: "jonas", kelias: "/keliones", laukti: (p) => expect(p.getByRole("article", { name: "Kelionė į Romą" })).toBeVisible() },
  { pavadinimas: "Nauja kelionė", kas: "jonas", kelias: "/keliones?nauja=1", laukti: (p) => expect(p.getByRole("region", { name: "Nauja kelionė" })).toBeVisible() },
  { pavadinimas: "Apžvalga", kas: "jonas", kelias: ROMA, laukti: (p) => expect(p.getByRole("heading", { level: 1, name: "Kelionė į Romą" })).toBeVisible() },
  { pavadinimas: "Pasiūlymai", kas: "jonas", kelias: `${ROMA}/pasiulymai`, laukti: (p) => expect(p.getByRole("article", { name: "Koliziejus" })).toBeVisible() },
  { pavadinimas: "Dienų planas", kas: "jonas", kelias: `${ROMA}/planas`, laukti: (p) => expect(p.getByText("OpenStreetMap contributors")).toBeVisible() },
  { pavadinimas: "Išlaidos", kas: "egle", kelias: `${ROMA}/islaidos`, laukti: (p) => expect(p.getByRole("region", { name: "Kaip atsiskaityti" })).toBeVisible() },
  { pavadinimas: "Nauja išlaida", kas: "egle", kelias: `${ROMA}/islaidos?nauja=1`, laukti: (p) => expect(p.getByRole("region", { name: "Nauja išlaida" })).toBeVisible() },
  { pavadinimas: "Pokalbis", kas: "jonas", kelias: `${ROMA}/pokalbis`, laukti: (p) => expect(p.getByRole("log")).toBeVisible() },
  { pavadinimas: "Užbaigta kelionė", kas: "ona", kelias: `/keliones/${KELIONES.ryga}`, laukti: (p) => expect(p.getByRole("heading", { level: 1, name: "Kelionė į Rygą" })).toBeVisible() },
  { pavadinimas: "Paskyra", kas: "tomas", kelias: "/paskyra", laukti: (p) => expect(p.getByRole("heading", { level: 1 })).toBeVisible() },
  { pavadinimas: "Paskyrų administravimas", kas: "admin", kelias: "/admin/paskyros", laukti: (p) => expect(p.getByRole("table")).toBeVisible() },
];

for (const [ekranas, viewport] of [
  ["kompiuteris", { width: 1280, height: 900 }],
  ["telefonas", { width: 360, height: 740 }],
] as const) {
  test.describe(`WCAG 2.2 AA – ${ekranas}`, () => {
    test.use({ viewport });

    for (const langas of LANGAI) {
      test(`TA54 ${langas.pavadinimas} (${ekranas}) – „axe“ pažeidimų nerasta`, async ({ page }) => {
        await page.route(/tile\.openstreetmap\.org/, (r) => r.fulfill({ status: 204 }));
        if (langas.kas) await prisijungti(page, langas.kas);
        await page.goto(langas.kelias);
        await langas.laukti(page);
        await bePazeidimu(page, langas.pavadinimas);
      });
    }
  });
}

test("TA54 Patvirtinimo langas ir pranešimai – „axe“ pažeidimų nerasta", async ({ page }) => {
  await prisijungti(page, "jonas");
  await page.goto(`${ROMA}/islaidos`);
  await page.getByRole("button", { name: /^Ištrinti išlaidą/ }).first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await bePazeidimu(page, "Patvirtinimo langas");
});

test("TA54 Išlaidą galima įvesti vien klaviatūra", async ({ page }) => {
  await prisijungti(page, "egle");
  await page.goto(`${ROMA}/islaidos`);

  // „Pereiti prie turinio“ – pirmas elementas, kurį pasiekia Tab
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Pereiti prie turinio" })).toBeFocused();

  // Iki mygtuko „Nauja išlaida“ – tik Tab
  const nauja = page.getByRole("link", { name: "Nauja išlaida" }).first();
  for (let i = 0; i < 60 && !(await nauja.evaluate((el) => el === document.activeElement)); i++) await page.keyboard.press("Tab");
  await expect(nauja).toBeFocused();
  await page.keyboard.press("Enter");

  const forma = page.getByRole("region", { name: "Nauja išlaida" });
  await expect(forma.getByLabel("Suma")).toBeFocused();
  await page.keyboard.type("100,00");
  await page.keyboard.press("Tab");
  await expect(forma.getByLabel("Aprašymas")).toBeFocused();
  await page.keyboard.type("Vakarienė");

  // Tomas nedalyvauja: Tab iki jo žymimojo langelio ir Space
  const tomas = forma.getByRole("checkbox", { name: /Tomas/ });
  for (let i = 0; i < 20 && !(await tomas.evaluate((el) => el === document.activeElement)); i++) await page.keyboard.press("Tab");
  await expect(tomas).toBeFocused();
  await page.keyboard.press("Space");
  await expect(tomas).not.toBeChecked();
  await expect(forma).toContainText("33,34");

  // Iki „Išsaugoti išlaidą“ ir Enter
  const issaugoti = forma.getByRole("button", { name: "Išsaugoti išlaidą" });
  for (let i = 0; i < 20 && !(await issaugoti.evaluate((el) => el === document.activeElement)); i++) await page.keyboard.press("Tab");
  await expect(issaugoti).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status").filter({ hasText: "Išlaida išsaugota" })).toBeVisible();

  const { data } = await admin.from("islaida").select("suma, islaidos_dalis(suma)").eq("kelione_id", KELIONES.roma).eq("aprasymas", "Vakarienė").single();
  expect(Number(data!.suma)).toBe(100);
  expect(data!.islaidos_dalis.map((d: { suma: number }) => Number(d.suma)).sort()).toEqual([33.33, 33.33, 33.34]);
});
