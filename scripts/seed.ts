// `npm run seed` – demonstracinės paskyros ir duomenys (maketų būsena).
// Galima leisti kelis kartus – rezultatas tas pats. Reikia veikiančios
// Supabase (`npx supabase start`) ir užpildyto .env.local.
import { atkurtiDemonstracinius, sukurtiAdminKlienta } from "./demo/atkurti";
import { DEMO_SLAPTAZODIS, PASKYROS } from "./demo/duomenys";

// Iš Docker konteinerio (kur veikia pg_cron) „localhost“ – pats konteineris,
// todėl kompiuteryje veikiančią sistemą pasiekiame per host.docker.internal
const NUMATYTAS_PRIMINIMU_URL = "http://host.docker.internal:3000/api/cron/priminimai";

/** Priminimų užduoties (P4) adresas ir raktas – į Supabase Vault (žr. migraciją …_priminimai.sql). */
async function nustatytiPriminimus() {
  const raktas = process.env.CRON_SECRET;
  if (!raktas) {
    console.warn("CRON_SECRET nenurodytas .env.local – priminimų užduotis neveiks, kol jo neįrašysite ir nepaleisite npm run seed.");
    return;
  }
  const url = process.env.PRIMINIMU_URL || NUMATYTAS_PRIMINIMU_URL;
  const { error } = await sukurtiAdminKlienta().rpc("nustatyti_priminimus", { p_url: url, p_raktas: raktas });
  if (error) throw new Error(`Nepavyko nustatyti priminimų užduoties: ${error.message}`);
  console.log(`Priminimų užduotis: kas valandą kviečiamas ${url}`);
}

atkurtiDemonstracinius()
  .then(nustatytiPriminimus)
  .then(() => {
    console.log("Demonstraciniai duomenys sukurti.");
    console.log(`Paskyros (slaptažodis visoms – ${DEMO_SLAPTAZODIS}):`);
    for (const p of Object.values(PASKYROS)) {
      if (p.elPastas) console.log(`  ${p.elPastas.padEnd(22)} ${p.vardas}`);
    }
  })
  .catch((klaida: unknown) => {
    console.error(klaida instanceof Error ? klaida.message : klaida);
    process.exit(1);
  });
