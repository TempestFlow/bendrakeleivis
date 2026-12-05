// npm run screenshots – ekrano nuotraukos D4 dokumentui (docs/ekrano_nuotraukos.md, failų pavadinimai privalomi).
// Kompiuteris – 1440 × 900 (visas puslapis, kaip maketuose), telefonas – 390 × 844 (tik ekranas),
// deviceScaleFactor 2. Prieš ir po fotografavimo demonstraciniai duomenys atkuriami (kaip `npm run seed`).
// Vietų paieška imituojama – į Nominatim nesikreipiama; žemėlapio plytelės – tikros OpenStreetMap.
import { expect, test, type Page } from "@playwright/test";
import { atkurti, KELIONES, prisijungti, registracijosForma, ROMOS_KVIETIMO_KODAS } from "../../tests/e2e/pagalba";

const APLANKAS = "docs/screenshots";
const ROMA = `/keliones/${KELIONES.roma}`;

test.describe.configure({ mode: "serial" });
test.beforeAll(atkurti);
test.afterAll(atkurti);

type Nustatymai = {
  /** Visas puslapis (kompiuteris, kaip maketuose) ar tik ekranas (telefonas). */
  visasPuslapis: boolean;
  /** Lange yra žemėlapis – jis kraunamas tik naršyklėje, todėl jo reikia palaukti. */
  zemelapis?: boolean;
  /**
   * Atidarytas patvirtinimo langas: jo tamsus fonas dengia tik ekraną, todėl ekrano
   * aukštis prilyginamas puslapio aukščiui ir fotografuojamas visas ekranas.
   */
  dialogas?: boolean;
};

/** Palaukia šriftų ir žemėlapio plytelių, tada nufotografuoja. */
async function fotografuoti(page: Page, failas: string, { visasPuslapis, zemelapis, dialogas }: Nustatymai) {
  await page.evaluate(() => document.fonts.ready);
  if (zemelapis) {
    await page.locator(".leaflet-container").first().waitFor();
    // Be interneto plytelės neįsikrauna – tada fotografuojama be jų
    await page.locator(".leaflet-tile-loaded").first().waitFor({ timeout: 15_000 }).catch(() => {});
    await page.waitForTimeout(2_000); // likusios plytelės ir žymekliai
  }
  if (dialogas) {
    const aukstis = await page.evaluate(() => document.documentElement.scrollHeight);
    await page.setViewportSize({ width: page.viewportSize()!.width, height: aukstis });
    visasPuslapis = false;
  }
  await page.screenshot({ path: `${APLANKAS}/${failas}`, fullPage: visasPuslapis, animations: "disabled", caret: "hide" });
}

const KOMPIUTERIS = { visasPuslapis: true };
const TELEFONAS = { visasPuslapis: false };

/** Fokuso rėmelis nuotraukoje nereikalingas. */
const nuimtiFokusa = (page: Page) => page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());

/** Vietų paieškos atsakymas (kaip 12 makete) – be kreipimosi į Nominatim. */
async function imituotiPaieska(page: Page) {
  await page.route("**/api/vietos**", (r) =>
    r.fulfill({
      json: {
        vietos: [
          { pavadinimas: "Trastevere", adresas: "Trastevere, Roma, Lazio, Italia", platuma: 41.8867, ilguma: 12.4694 },
          { pavadinimas: "Viale di Trastevere", adresas: "Viale di Trastevere, Roma", platuma: 41.8811, ilguma: 12.4707 },
          { pavadinimas: "Stazione Roma Trastevere", adresas: "Stazione Roma Trastevere", platuma: 41.8728, ilguma: 12.4688 },
        ],
      },
    }),
  );
}

test.describe("Kompiuteris 1440 × 900", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("01 Prisijungimas ir registracija", async ({ page }) => {
    // Svečias atidaro kvietimo nuorodą ir bando registruotis užimtu el. paštu
    await page.goto(`/k/${ROMOS_KVIETIMO_KODAS}`);
    const forma = registracijosForma(page);
    await forma.getByLabel("Vardas").fill("Eglė");
    await forma.getByLabel("El. paštas").fill("egle@example.com");
    await forma.getByLabel("Slaptažodis", { exact: true }).fill("Slaptas123");
    await forma.getByLabel("Sutinku su").check();
    await forma.getByRole("button", { name: "Registruotis" }).click();
    await expect(forma.getByText("Šis el. paštas jau užregistruotas")).toBeVisible();
    await fotografuoti(page, "01_prisijungimas.png", KOMPIUTERIS);
  });

  test("02 Mano kelionės", async ({ page }) => {
    await prisijungti(page, "jonas");
    await page.goto("/keliones?nauja=1");
    await expect(page.getByRole("region", { name: "Nauja kelionė" })).toBeVisible();
    await nuimtiFokusa(page);
    await fotografuoti(page, "02_mano_keliones.png", KOMPIUTERIS);
  });

  test("03 Kelionės apžvalga", async ({ page }) => {
    await prisijungti(page, "jonas");
    await page.goto(ROMA);
    await expect(page.getByRole("region", { name: /^Nariai/ })).toBeVisible();
    await fotografuoti(page, "03_keliones_apzvalga.png", KOMPIUTERIS);
  });

  test("04 Pasiūlymai ir balsavimas", async ({ page }) => {
    await imituotiPaieska(page);
    await prisijungti(page, "jonas");
    await page.goto(`${ROMA}/pasiulymai`);
    const forma = page.getByRole("region", { name: "Naujas pasiūlymas" });
    await forma.getByLabel("Vietos paieška").fill("Trastevere");
    await forma.getByRole("button", { name: "Ieškoti" }).click();
    await forma.getByRole("radio", { name: "Trastevere, Roma, Lazio, Italia" }).check();
    await forma.getByLabel("Diena").selectOption({ label: "2 diena" });
    await forma.getByLabel("Komentaras").fill("Vakarienė senamiestyje");
    await nuimtiFokusa(page);
    await fotografuoti(page, "04_pasiulymai.png", { ...KOMPIUTERIS, zemelapis: true });
  });

  test("05 Dienų planas", async ({ page }) => {
    await prisijungti(page, "jonas");
    await page.goto(`${ROMA}/planas`);
    await page.getByRole("button", { name: "Keisti „Navonos aikštė“" }).click();
    await expect(page.getByLabel("Laikas")).toBeVisible();
    await fotografuoti(page, "05_dienu_planas.png", { ...KOMPIUTERIS, zemelapis: true });
  });

  test("06 Išlaidos ir skolų suvestinė", async ({ page }) => {
    await prisijungti(page, "jonas");
    await page.goto(`${ROMA}/islaidos`);
    await expect(page.getByRole("region", { name: "Kaip atsiskaityti" })).toContainText("Tomas pažymėjo, kad grąžino 142,00 €");
    await fotografuoti(page, "06_islaidos.png", KOMPIUTERIS);
  });

  test("07 Grupės pokalbis", async ({ page }) => {
    await prisijungti(page, "jonas");
    await page.goto(`${ROMA}/pokalbis`);
    await expect(page.getByText("Naujos žinutės (2)")).toBeVisible();
    await fotografuoti(page, "07_pokalbis.png", KOMPIUTERIS);
  });

  test("08 Paskyrų administravimas", async ({ page }) => {
    await prisijungti(page, "admin");
    await page.getByRole("button", { name: "Blokuoti naudotoją Mantas" }).click();
    await expect(page.getByRole("dialog", { name: "Užblokuoti paskyrą?" })).toBeVisible();
    await fotografuoti(page, "08_administravimas.png", { ...KOMPIUTERIS, dialogas: true });
  });
});

test.describe("Telefonas 390 × 844", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test("09a Telefonas – pasiūlymai", async ({ page }) => {
    await prisijungti(page, "jonas");
    await page.goto(`${ROMA}/pasiulymai`);
    // Kaip 17 makete: Jonas pasirinko pirmą datų variantą, bet dar nebalsavo
    await page.getByRole("region", { name: "Kelionės datos – balsavimas" }).getByRole("radio", { name: "2027-06-10 – 2027-06-17" }).check();
    await fotografuoti(page, "09a_telefonas_pasiulymai.png", TELEFONAS);
  });

  test("09b Telefonas – išlaidos (skolininkas)", async ({ page }) => {
    await prisijungti(page, "egle");
    await page.goto(`${ROMA}/islaidos`);
    await expect(page.getByRole("region", { name: "Kaip atsiskaityti" })).toContainText("Jūs → Ona");
    await fotografuoti(page, "09b_telefonas_islaidos.png", TELEFONAS);
  });

  test("09c Telefonas – nauja išlaida", async ({ page }) => {
    await prisijungti(page, "egle");
    await page.goto(`${ROMA}/islaidos?nauja=1`);
    const forma = page.getByRole("region", { name: "Nauja išlaida" });
    await forma.getByLabel("Suma").fill("100,00");
    await forma.getByLabel("Aprašymas").fill("Vakarienė");
    await forma.getByRole("checkbox", { name: /Tomas/ }).uncheck();
    await expect(forma).toContainText("33,34 €");
    await nuimtiFokusa(page);
    await fotografuoti(page, "09c_telefonas_nauja_islaida.png", TELEFONAS);
  });
});
