// Supabase klientas naršyklėje (kliento komponentams): realaus laiko prenumeratoms ir
// prisijungimui su „Google“. Sesija saugoma slapukuose, todėl ją mato ir serveris.
import { createBrowserClient } from "@supabase/ssr";

export function sukurtiNarsyklesSupabase() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}
