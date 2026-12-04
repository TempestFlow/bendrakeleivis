import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";
import { defineConfig } from "vitest/config";

// API testai (npm run test:api): supabase-js užklausos tiesiai į vietinę Supabase
// (RLS, apribojimai, Postgres funkcijos). Reikia `npx supabase start` ir .env.local.
// Failai vykdomi po vieną, nes visi naudoja tą pačią duomenų bazę ir
// kiekvienas failas pradžioje atkuria demonstracinius duomenis.
const aplinka = existsSync(".env.local") ? parseEnv(readFileSync(".env.local", "utf8")) : {};

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./", import.meta.url)) },
  },
  test: {
    include: ["tests/api/**/*.test.ts"],
    environment: "node",
    env: aplinka as Record<string, string>,
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 120_000,
  },
});
