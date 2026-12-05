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

/**
 * Prisijungimas prie kelionės pagal kvietimą (DB funkcija prisijungti_pagal_kvietima).
 * Grąžina adresą, į kurį nukreipti: kelionę arba „Mano kelionės“ su paaiškinimu.
 * Pašalintas narys grįžti gali tik pagal naują asmeninį kvietimą (taisyklė 8, README).
 */
export async function prisijungtiPagalKvietima(kodas: string, pranestiSekme = true): Promise<string> {
  const supabase = await sukurtiSupabase();
  const { data: kelionesId, error } = await supabase.rpc("prisijungti_pagal_kvietima", { p_kodas: kodas });
  if (error?.hint === "pasalintas") return "/keliones?pranesimas=pasalintasIsKeliones";
  if (error?.hint === "administratorius") return "/admin/paskyros?pranesimas=administratoriusNeprisijungia";
  if (error || !kelionesId) return "/keliones?pranesimas=kvietimasNebegalioja";
  return pranestiSekme ? `/keliones/${kelionesId}?pranesimas=prisijungtaPrieKeliones` : `/keliones/${kelionesId}`;
}
