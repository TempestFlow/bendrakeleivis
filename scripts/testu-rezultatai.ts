// Testų rezultatų failas docs/testu_rezultatai.md (D4 dokumentui).
//
// Paleidimas (reikia veikiančios vietinės Supabase, žr. README):
//   npx tsx --env-file-if-exists=.env.local scripts/testu-rezultatai.ts
//   npx tsx scripts/testu-rezultatai.ts --be-paleidimo   # tik perrašo failą iš paskutinių rezultatų
//
// Scenarijus paeiliui paleidžia vienetų (Vitest), API (Vitest) ir naršyklės (Playwright) testus
// su JSON ataskaitomis, tada kiekvieną testą priskiria testavimo atvejui pagal pavadinimo
// pradžią „TAn …“ ir surašo lentelę „TA | Būsena | Komentaras“ visiems TA iš
// docs/testavimo_atvejai.md. Rankiniai atvejai pažymimi „Neatliktas – rankinis“.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const APLANKAS = ".testu-rezultatai"; // JSON ataskaitos (.gitignore)
const REZULTATAI = "docs/testu_rezultatai.md";

type Rusis = "Vienetų" | "API" | "E2E";
type Busena = "sekmingas" | "nesekmingas" | "praleistas";
type Testas = { rusis: Rusis; failas: string; pavadinimas: string; busena: Busena; trukme: number };

const RUSYS: { rusis: Rusis; failas: string; komanda: string; aplinka?: Record<string, string> }[] = [
  { rusis: "Vienetų", failas: "vienetu.json", komanda: `npx vitest run --reporter=default --reporter=json --outputFile.json=${APLANKAS}/vienetu.json` },
  {
    rusis: "API",
    failas: "api.json",
    komanda: `npx vitest run --config vitest.api.config.mts --reporter=default --reporter=json --outputFile.json=${APLANKAS}/api.json`,
  },
  {
    rusis: "E2E",
    failas: "e2e.json",
    komanda: "npx playwright test --reporter=list,json",
    aplinka: { PLAYWRIGHT_JSON_OUTPUT_NAME: join(APLANKAS, "e2e.json") },
  },
];

// Atvejai, kuriems reikia paaiškinimo prie automatinio rezultato
const PASTABOS: Record<number, string> = {
  5: "Rankinis – patikrinti su tikra „Google“ paskyra, įjungus OAuth klientą (README „Paskyros ir prisijungimas“).",
  40: "Nuorodos galiojimas 1 val. – Supabase Auth nustatymas `otp_expiry = 3600` (supabase/config.jsonc); valandos laukimas testu netikrinamas.",
  47: "E2E užraktas sutrumpintas iki 6 s (`LOGIN_LOCK_MINUTES=0.1`); 15 min. trukmė tikrinama vienetų testu.",
  54: "Automatinė dalis – axe (WCAG 2.2 AA) 14 langų ir darbas vien klaviatūra; ekrano skaitytuvas – rankinis.",
  55: "Rankinis – peržiūrėti visus langus. Automatinė dalis (formatai, lietuviški klaidų pranešimai, kalbos failas) – vienetų testai.",
};

// ---------------------------------------------------------------------
// 1. Testų paleidimas
// ---------------------------------------------------------------------

function paleisti() {
  mkdirSync(APLANKAS, { recursive: true });
  for (const r of RUSYS) {
    console.log(`\n=== ${r.rusis} testai: ${r.komanda}\n`);
    // Nesėkmingi testai nestabdo scenarijaus – jie bus pažymėti lentelėje
    spawnSync(r.komanda, { stdio: "inherit", shell: true, env: { ...process.env, ...r.aplinka } });
  }
}

// ---------------------------------------------------------------------
// 2. JSON ataskaitų skaitymas
// ---------------------------------------------------------------------

type VitestJson = {
  testResults: { name: string; assertionResults: { title: string; status: string; duration?: number | null }[] }[];
};

function vitestRezultatai(rusis: Rusis, failas: string): Testas[] {
  const json = JSON.parse(readFileSync(failas, "utf8")) as VitestJson;
  return json.testResults.flatMap((f) =>
    f.assertionResults.map((a) => ({
      rusis,
      failas: f.name.replace(/\\/g, "/").replace(/^.*\/tests\//, "tests/"),
      pavadinimas: a.title,
      busena: a.status === "passed" ? "sekmingas" : a.status === "failed" ? "nesekmingas" : "praleistas",
      trukme: a.duration ?? 0,
    })),
  );
}

type PlaywrightSuite = {
  file?: string;
  specs?: { title: string; file: string; tests: { status: string; results: { duration: number }[] }[] }[];
  suites?: PlaywrightSuite[];
};

function playwrightRezultatai(failas: string): Testas[] {
  const json = JSON.parse(readFileSync(failas, "utf8")) as { suites: PlaywrightSuite[] };
  const testai: Testas[] = [];
  const eiti = (s: PlaywrightSuite) => {
    for (const spec of s.specs ?? []) {
      for (const t of spec.tests) {
        // expected – sėkmingas; flaky – pavyko tik pakartojus (laikomas sėkmingu, bet pažymimas)
        testai.push({
          rusis: "E2E",
          failas: `tests/e2e/${spec.file}`,
          pavadinimas: spec.title + (t.status === "flaky" ? " (pavyko pakartojus)" : ""),
          busena: t.status === "expected" || t.status === "flaky" ? "sekmingas" : t.status === "skipped" ? "praleistas" : "nesekmingas",
          trukme: t.results.reduce((suma, r) => suma + r.duration, 0),
        });
      }
    }
    s.suites?.forEach(eiti);
  };
  json.suites.forEach(eiti);
  return testai;
}

// ---------------------------------------------------------------------
// 3. Testavimo atvejai ir lentelė
// ---------------------------------------------------------------------

type Atvejis = { nr: number; pavadinimas: string; budas: string };

/** „### TA5 – Pirmas prisijungimas su „Google“ (TS2; Rankinis)“ → { nr: 5, pavadinimas, budas: "Rankinis" } */
function atvejai(): Atvejis[] {
  const tekstas = readFileSync("docs/testavimo_atvejai.md", "utf8");
  return [...tekstas.matchAll(/^### TA(\d+) – (.+) \(TS\d+; ([^)]+)\)$/gm)].map((m) => ({
    nr: Number(m[1]),
    pavadinimas: m[2],
    budas: m[3],
  }));
}

/** Visi TA numeriai testo pavadinime („TA11 … (TA56 – …)“ → [11, 56]). */
const taNumeriai = (pavadinimas: string) => [...pavadinimas.matchAll(/\bTA(\d+)\b/g)].map((m) => Number(m[1]));

const sekundes = (ms: number) => `${(ms / 1000).toLocaleString("lt-LT", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} s`;
const ekranuoti = (tekstas: string) => tekstas.replace(/\|/g, "\\|");

function ataskaita(testai: Testas[]): string {
  const visi = atvejai();
  const eilutes: string[] = [];
  const skaiciai = { sekmingi: 0, nesekmingi: 0, neatlikti: 0 };

  for (const a of visi) {
    const sie = testai.filter((t) => taNumeriai(t.pavadinimas).includes(a.nr));
    const atlikti = sie.filter((t) => t.busena !== "praleistas");
    const rankinis = /^Rankinis$/i.test(a.budas);
    const rusys = [...new Set(atlikti.map((t) => t.rusis))];
    const kiekis = rusys.map((r) => `${r} ${atlikti.filter((t) => t.rusis === r).length}`).join(", ");
    const laikas = sekundes(atlikti.reduce((s, t) => s + t.trukme, 0));

    let busena: string;
    let komentaras: string;
    if (rankinis) {
      busena = "Neatliktas – rankinis";
      const automatiniai = atlikti.length ? ` Automatiniai testai: ${kiekis}, ${atlikti.every((t) => t.busena === "sekmingas") ? "sėkmingi" : "yra nesėkmingų"}.` : "";
      komentaras = (PASTABOS[a.nr] ?? "Rankinis.") + automatiniai;
      skaiciai.neatlikti++;
    } else if (!atlikti.length) {
      busena = "Neatliktas";
      komentaras = "Nėra automatinio testo";
      skaiciai.neatlikti++;
    } else if (atlikti.some((t) => t.busena === "nesekmingas")) {
      busena = "Nesėkmingas";
      const blogi = atlikti.filter((t) => t.busena === "nesekmingas").map((t) => `„${t.pavadinimas}“`);
      komentaras = `${kiekis} · nepavyko: ${blogi.join("; ")}`;
      skaiciai.nesekmingi++;
    } else {
      busena = "Sėkmingas";
      komentaras = `${kiekis} · ${laikas}${PASTABOS[a.nr] ? ` · ${PASTABOS[a.nr]}` : ""}`;
      skaiciai.sekmingi++;
    }
    eilutes.push(`| TA${a.nr} – ${ekranuoti(a.pavadinimas)} | ${busena} | ${ekranuoti(komentaras)} |`);
  }

  // Suvestinė pagal testų rūšį
  const pagalRusi = (["Vienetų", "API", "E2E"] as Rusis[]).map((r) => {
    const sie = testai.filter((t) => t.rusis === r);
    const n = (b: Busena) => sie.filter((t) => t.busena === b).length;
    return `| ${r === "E2E" ? "Naršyklės (Playwright)" : `${r} (Vitest)`} | ${n("sekmingas")} | ${n("nesekmingas")} | ${n("praleistas")} | ${sie.length} | ${sekundes(sie.reduce((s, t) => s + t.trukme, 0))} |`;
  });
  const n = (b: Busena) => testai.filter((t) => t.busena === b).length;
  const be = testai.filter((t) => !taNumeriai(t.pavadinimas).length);

  const data = new Date().toLocaleString("sv-SE", { timeZone: "Europe/Vilnius" }).slice(0, 16);
  return `# Testų rezultatai

Sugeneruota ${data} scenarijumi \`scripts/testu-rezultatai.ts\` (žr. README „Testai ir rezultatai“).
Aplinka: kompiuteris su Windows, Node.js ${process.versions.node}, vietinė Supabase (Supabase CLI, Docker), Chromium (Playwright), gamybinė versija (\`next build\` + \`next start\`).
Testavimo atvejai – [\`docs/testavimo_atvejai.md\`](testavimo_atvejai.md).

## Suvestinė

**Testavimo atvejai TA1–TA${visi.at(-1)?.nr}:** sėkmingi ${skaiciai.sekmingi}, nesėkmingi ${skaiciai.nesekmingi}, neatlikti ${skaiciai.neatlikti} (iš ${visi.length}).

| Automatiniai testai | Sėkmingi | Nesėkmingi | Praleisti | Iš viso | Trukmė |
|---|---|---|---|---|---|
${pagalRusi.join("\n")}
| **Iš viso** | **${n("sekmingas")}** | **${n("nesekmingas")}** | **${n("praleistas")}** | **${testai.length}** | **${sekundes(testai.reduce((s, t) => s + t.trukme, 0))}** |
${be.length ? `\nTestai be TA numerio: ${be.map((t) => `„${t.pavadinimas}“`).join(", ")}.\n` : ""}
## Testavimo atvejai

Komentare – kiek automatinių testų kiekvienos rūšies tikrina atvejį ir bendra jų trukmė.

| TA | Būsena | Komentaras |
|---|---|---|
${eilutes.join("\n")}

## Visi automatiniai testai

| Testas | Rūšis | Failas | Būsena | Trukmė |
|---|---|---|---|---|
${testai
  .map((t) => `| ${ekranuoti(t.pavadinimas)} | ${t.rusis} | \`${t.failas}\` | ${{ sekmingas: "Sėkmingas", nesekmingas: "Nesėkmingas", praleistas: "Praleistas" }[t.busena]} | ${sekundes(t.trukme)} |`)
  .join("\n")}
`;
}

// ---------------------------------------------------------------------

if (!process.argv.includes("--be-paleidimo")) paleisti();

const testai: Testas[] = [];
for (const r of RUSYS) {
  const failas = join(APLANKAS, r.failas);
  if (!existsSync(failas)) {
    console.error(`Nėra ${failas} – ${r.rusis} testų rezultatų nebus.`);
    continue;
  }
  testai.push(...(r.rusis === "E2E" ? playwrightRezultatai(failas) : vitestRezultatai(r.rusis, failas)));
}
writeFileSync(REZULTATAI, ataskaita(testai));
console.log(`\nĮrašyta ${REZULTATAI}: ${testai.length} testų.`);
