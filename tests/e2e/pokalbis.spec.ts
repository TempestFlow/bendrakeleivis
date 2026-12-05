// Pokalbio E2E testai (TS24, TS25, TS33). Realaus laiko testai – du naršyklės kontekstai.
import { expect, test, type Browser, type Page } from "@playwright/test";
import { admin, atkurti, KELIONES, lauktiRealtime, prisijungti } from "./pagalba";
import type { PaskyrosRaktas } from "@/scripts/demo/duomenys";

test.beforeEach(atkurti);
test.afterAll(atkurti);

const POKALBIS = `/keliones/${KELIONES.roma}/pokalbis`;
const zinutes = (page: Page) => page.getByRole("log");
const laukas = (page: Page) => page.getByRole("textbox", { name: "Žinutė" });
const siusti = (page: Page) => page.getByRole("button", { name: "Siųsti" });

/** Antras naršyklės kontekstas (kitas naudotojas) atidarytame pokalbyje. */
async function kitasNarys(browser: Browser, kas: PaskyrosRaktas) {
  const kontekstas = await browser.newContext();
  const page = await kontekstas.newPage();
  await prisijungti(page, kas);
  await page.goto(POKALBIS);
  return { page, uzdaryti: () => kontekstas.close() };
}

test("TA37 Žinutė per 2 s atsiranda kito nario lange be perkrovimo", async ({ page, browser }) => {
  await prisijungti(page, "jonas");
  await page.goto(POKALBIS);
  await lauktiRealtime(page);
  // Jei puslapis persikrautų, ši žymė dingtų
  await page.evaluate(() => ((window as unknown as { nePerkrauta: boolean }).nePerkrauta = true));

  const ona = await kitasNarys(browser, "ona");
  await laukas(ona.page).fill("Susitinkame 9 val. prie Trevi?");
  await siusti(ona.page).click();
  // Onos lange: savo žinutė dešinėje („Jūs“), laukas išvalytas
  await expect(zinutes(ona.page).getByText("Susitinkame 9 val. prie Trevi?")).toBeVisible();
  await expect(laukas(ona.page)).toHaveValue("");

  await expect(zinutes(page).getByText("Susitinkame 9 val. prie Trevi?")).toBeVisible({ timeout: 2_000 });
  await expect(zinutes(page).getByText(/^Ona · \d{2}:\d{2}$/).last()).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { nePerkrauta?: boolean }).nePerkrauta)).toBe(true);
  await ona.uzdaryti();
});

/** Dabartinė valanda Lietuvos laiku (taip skaičiuoja ir demonstracinių duomenų atkūrimas). */
const vilniausValanda = () => Number(new Date().toLocaleString("en-GB", { timeZone: "Europe/Vilnius", hour: "2-digit", hourCycle: "h23" }));

test("TA37 Linija „Naujos žinutės (2)“ ir išdėstymas kaip 15 makete", async ({ page }) => {
  await prisijungti(page, "jonas");
  await page.goto(POKALBIS);
  const log = zinutes(page);
  await expect(log.getByText("Naujos žinutės (2)")).toBeVisible();
  // Demonstracinės žinutės – šiandien 10:40–10:52, o jei seed leistas iki 11 val. – vakar (README, 11 sprendimas)
  await expect(log.getByText(vilniausValanda() >= 11 ? "Šiandien" : "Vakar", { exact: true })).toBeVisible();
  await expect(log.getByText(/^Jūs · 10:47$/)).toBeVisible();
  await expect(log.getByText(/^Eglė · 10:50$/)).toBeVisible();
  await expect(log.getByText("Žinutė ištrinta")).toBeVisible();
  await expect(log.getByText("Gal vis dėlto birželio pradžioje?")).toHaveCount(0);
  // Atidarius pokalbį skaitiklis dingsta, o „Mano kelionės“ kortelėje – nebėra „naujų žinučių“
  await expect(page.getByRole("navigation", { name: "Kelionės skirtukai" }).first().getByRole("link", { name: "Pokalbis" })).toHaveAccessibleName("Pokalbis");
  await page.goto("/keliones");
  await expect(page.getByRole("article", { name: "Kelionė į Romą" })).not.toContainText("naujos žinutės");
});

test("TA38 Tuščios žinutės išsiųsti negalima, daugiau nei 1000 simbolių įvesti neleidžiama", async ({ page }) => {
  await prisijungti(page, "ona");
  await page.goto(POKALBIS);
  await expect(page.getByText("0 / 1000")).toBeVisible();
  await expect(siusti(page)).toBeDisabled();
  await laukas(page).fill("    ");
  await expect(siusti(page)).toBeDisabled();
  // Enter tuščiame lauke nieko nesiunčia
  await laukas(page).press("Enter");

  await laukas(page).fill("a".repeat(1001));
  await expect(laukas(page)).toHaveValue("a".repeat(1000));
  await expect(page.getByText("1000 / 1000")).toBeVisible();
  await expect(siusti(page)).toBeEnabled();

  const { count } = await admin.from("pokalbio_zinute").select("id", { count: "exact", head: true }).eq("kelione_id", KELIONES.roma);
  expect(count).toBe(5);
});

test("TA39 Ištrinti galima tik savo žinutę – lieka „Žinutė ištrinta“", async ({ page, browser }) => {
  await prisijungti(page, "ona");
  await page.goto(POKALBIS);
  const log = zinutes(page);
  // Prie Jono žinutės šalinimo mygtuko nėra, prie savo – yra
  await expect(log.getByRole("button", { name: /^Ištrinti žinutę/ })).toHaveCount(1);
  await expect(log.getByRole("button", { name: "Ištrinti žinutę, išsiųstą 10:47" })).toHaveCount(0);

  const jonas = await kitasNarys(browser, "jonas");
  await lauktiRealtime(jonas.page);

  await log.getByRole("button", { name: "Ištrinti žinutę, išsiųstą 10:42" }).click();
  const langas = page.getByRole("dialog", { name: "Ištrinti žinutę?" });
  await langas.getByRole("button", { name: "Ištrinti" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Žinutė ištrinta" })).toBeVisible();
  await expect(log.getByText("Gal 2 dieną einame į Koliziejų? Pridėjau pasiūlymą.")).toHaveCount(0);
  await expect(log.getByText("Žinutė ištrinta")).toHaveCount(2);

  // Jonas ištrynimą mato be perkrovimo
  await expect(zinutes(jonas.page).getByText("Gal 2 dieną einame į Koliziejų? Pridėjau pasiūlymą.")).toHaveCount(0, { timeout: 2_000 });
  await jonas.uzdaryti();

  const { data } = await admin.from("pokalbio_zinute").select("busena").eq("tekstas", "Gal 2 dieną einame į Koliziejų? Pridėjau pasiūlymą.").single();
  expect(data?.busena).toBe("istrinta");
});

test("TA48 Žinutė su <script> rodoma kaip tekstas, scenarijus nevykdomas", async ({ page }) => {
  let dialogas = false;
  page.on("dialog", (d) => {
    dialogas = true;
    return d.dismiss();
  });
  await prisijungti(page, "tomas");
  await page.goto(POKALBIS);
  const pavojinga = `<script>alert(1)</script><img src=x onerror="alert(2)">`;
  await laukas(page).fill(pavojinga);
  await laukas(page).press("Enter");
  await expect(zinutes(page).getByText(pavojinga)).toBeVisible();
  await expect(laukas(page)).toHaveValue("");
  expect(await zinutes(page).locator("script, img").count()).toBe(0);
  expect(dialogas).toBe(false);
});

test("TA11 Užbaigtoje kelionėje pokalbį galima tik skaityti", async ({ page }) => {
  await prisijungti(page, "ona");
  await page.goto(`/keliones/${KELIONES.ryga}/pokalbis`);
  await expect(page.getByText("Kelionė užbaigta – pokalbį galima tik skaityti.")).toBeVisible();
  await expect(laukas(page)).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Ištrinti žinutę/ })).toHaveCount(0);
});
