// Supabase klientas su slaptu serverio raktu. Jis APEINA RLS, todėl naudojamas tik
// serveryje ir tik tam, ko negali padaryti pats naudotojas: paskyrų blokavimui ir
// ištrynimui (Auth administratoriaus API), užrakto po nesėkmingų bandymų skaitikliui,
// priminimų užduočiai ir demonstraciniams duomenims.
// `server-only` neleidžia šio failo netyčia įtraukti į naršyklės kodą.
import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseAdresas } from "@/lib/aplinka";

export function sukurtiAdminSupabase() {
  const raktas = process.env.SUPABASE_SECRET_KEY;
  if (!raktas) {
    throw new Error("Nenurodytas aplinkos kintamasis SUPABASE_SECRET_KEY (žr. .env.example).");
  }
  return createClient(supabaseAdresas(), raktas, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
