// Kvietimo informacija juostai „X kviečia jus į kelionę „…“ (N nariai)“ (verslo taisyklė 7).
import "server-only";
import { sukurtiSupabase } from "@/lib/supabase/server";

export type KvietimoInformacija = {
  kodas: string;
  pavadinimas: string;
  organizatorius: string;
  nariuSkaicius: number;
  galioja: boolean;
};

/** Kvietimo kodas – 16 raidžių ir skaitmenų (N12.8). */
export function arKvietimoKodas(kodas: string | undefined | null): kodas is string {
  return typeof kodas === "string" && /^[A-Za-z0-9]{16}$/.test(kodas);
}

/** Grąžina kvietimo informaciją arba null, jei tokio kodo nėra. Veikia ir neprisijungus. */
export async function kvietimoInformacija(kodas: string): Promise<KvietimoInformacija | null> {
  if (!arKvietimoKodas(kodas)) return null;
  const supabase = await sukurtiSupabase();
  const { data } = await supabase.rpc("kvietimo_informacija", { p_kodas: kodas });
  const eilute = (data as Array<{ pavadinimas: string; organizatorius: string; nariu_skaicius: number; galioja: boolean }> | null)?.[0];
  if (!eilute) return null;
  return {
    kodas,
    pavadinimas: eilute.pavadinimas,
    organizatorius: eilute.organizatorius,
    nariuSkaicius: eilute.nariu_skaicius,
    galioja: eilute.galioja,
  };
}
