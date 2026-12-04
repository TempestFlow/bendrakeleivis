// Supabase klientas serverio komponentams, serverio veiksmams ir maršrutams.
// Jis naudoja prisijungusio naudotojo sesiją (slapukus), todėl visoms užklausoms
// galioja duomenų bazės eilučių lygio saugumo (RLS) politikos.
import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabaseAdresas, supabaseViesasRaktas } from "@/lib/aplinka";

export async function sukurtiSupabase() {
  const slapukai = await cookies();

  return createServerClient(supabaseAdresas(), supabaseViesasRaktas(), {
    cookies: {
      getAll() {
        return slapukai.getAll();
      },
      setAll(slapukaiNustatyti) {
        try {
          slapukaiNustatyti.forEach(({ name, value, options }) => slapukai.set(name, value, options));
        } catch {
          // Serverio komponentai slapukų keisti negali. Tai nesvarbu: sesiją atnaujina proxy.ts,
          // o serverio veiksmuose ir maršrutuose slapukai įrašomi įprastai.
        }
      },
    },
  });
}
