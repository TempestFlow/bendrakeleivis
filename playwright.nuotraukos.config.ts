import { existsSync } from "node:fs";
import { defineConfig } from "@playwright/test";

// Ekrano nuotraukos D4 dokumentui: npm run screenshots → docs/screenshots/ (žr. docs/ekrano_nuotraukos.md).
// Fotografuojama gamybinė versija su demonstraciniais duomenimis (scenarijus juos atkuria pats).
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const PRIEVADAS = 3100;
const ADRESAS = process.env.E2E_BASE_URL ?? `http://localhost:${PRIEVADAS}`;

export default defineConfig({
  testDir: "scripts/nuotraukos",
  testMatch: "nuotraukos.ts",
  workers: 1,
  timeout: 90_000,
  reporter: "list",
  // Ne testų rezultatų aplankas – jo Playwright neišvalo kitų testų metu
  outputDir: ".testu-rezultatai/nuotraukos",
  use: {
    baseURL: ADRESAS,
    locale: "lt-LT",
    timezoneId: "Europe/Vilnius",
    browserName: "chromium",
    deviceScaleFactor: 2,
  },
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: `npm run build && npx next start -p ${PRIEVADAS}`,
        url: `${ADRESAS}/privatumas`,
        reuseExistingServer: true,
        timeout: 240_000,
      },
});
