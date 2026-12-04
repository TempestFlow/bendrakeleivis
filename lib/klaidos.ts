// Supabase ir duomenų bazės klaidos → suprantamas lietuviškas tekstas.
// Naudotojui niekada nerodome „Error 500“ ar angliško teksto (N1.1, N4.1):
// žinomos klaidos turi savo tekstą, visos kitos – bendrą „Nepavyko išsaugoti…“.
import { t, zodynas, type Raktas } from "@/lib/i18n";

/** Supabase Auth klaidos kodas (pvz., „invalid_credentials“) → tekstas. */
export function authKlaida(kodas: string | undefined, numatytasis: Raktas = "bendra.nepavykoIssaugoti"): string {
  if (kodas && Object.hasOwn(zodynas.authKlaidos, kodas)) {
    return t(`authKlaidos.${kodas as keyof typeof zodynas.authKlaidos}`);
  }
  return t(numatytasis);
}

/**
 * Duomenų bazės funkcijų klaida → tekstas. Mūsų Postgres funkcijos klaidos
 * „hint“ lauke grąžina raktą (pvz., „narys_neatsiskaites“) – žr. supabase/migrations.
 */
export function dbKlaida(
  klaida: { hint?: string | null } | null | undefined,
  numatytasis: Raktas = "bendra.nepavykoIssaugoti",
): string {
  const raktas = klaida?.hint;
  if (raktas && Object.hasOwn(zodynas.dbKlaidos, raktas)) {
    return t(`dbKlaidos.${raktas as keyof typeof zodynas.dbKlaidos}`);
  }
  return t(numatytasis);
}
