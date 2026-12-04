// `npm run seed` – demonstracinės paskyros ir duomenys (maketų būsena).
// Galima leisti kelis kartus – rezultatas tas pats. Reikia veikiančios
// Supabase (`npx supabase start`) ir užpildyto .env.local.
import { atkurtiDemonstracinius } from "./demo/atkurti";
import { DEMO_SLAPTAZODIS, PASKYROS } from "./demo/duomenys";

atkurtiDemonstracinius()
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
