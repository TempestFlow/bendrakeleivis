// Aplinkos kintamieji (N12.7: slapti raktai – tik čia, ne kode).
// NEXT_PUBLIC_* reikšmės įrašomos į naršyklės kodą kompiliavimo metu, todėl jas
// reikia skaityti tiesiogiai `process.env.NEXT_PUBLIC_…` (ne per kintamąjį pavadinimą).

function privalomas(pavadinimas: string, reiksme: string | undefined): string {
  if (!reiksme) {
    throw new Error(
      `Nenurodytas aplinkos kintamasis ${pavadinimas}. Nukopijuokite .env.example į .env.local ir įrašykite reikšmes.`,
    );
  }
  return reiksme;
}

export function supabaseAdresas(): string {
  return privalomas("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL);
}

export function supabaseViesasRaktas(): string {
  return privalomas(
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
}

export function svetainesAdresas(): string {
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}

/** Nominatim reikalauja nurodyti sistemos pavadinimą (N7.1). */
export function nominatimUserAgent(): string {
  return process.env.NOMINATIM_USER_AGENT || "Bendrakeleivis/1.0";
}
