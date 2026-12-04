import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

// Testams reikia tų pačių raktų, kaip sistemai (pvz., demonstraciniams duomenims atkurti)
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

// Naršyklės (E2E) testai: npm run test:e2e.
// Testuojama gamybinė versija (next build + next start), kad greičio matavimai (TA49) būtų tikri.
// Atskiras prievadas 3100, kad netrukdytų `npm run dev` (3000).
const PRIEVADAS = 3100;
const ADRESAS = process.env.E2E_BASE_URL ?? `http://localhost:${PRIEVADAS}`;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: ADRESAS,
    locale: "lt-LT",
    timezoneId: "Europe/Vilnius",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: `npm run build && npx next start -p ${PRIEVADAS}`,
        // Viešas puslapis, kuris visada grąžina 200 (nepriklauso nuo prisijungimo)
        url: `${ADRESAS}/privatumas`,
        reuseExistingServer: !process.env.CI,
        timeout: 240_000,
        // TA47: užraktas po 5 nesėkmingų bandymų testuose trunka 6 s, ne 15 min.
        env: { LOGIN_LOCK_MINUTES: "0.1" },
      },
});
