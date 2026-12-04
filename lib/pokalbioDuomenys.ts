// Kelionės pokalbio žinutės (skaitoma naudotojo vardu – RLS leidžia tik aktyviems nariams, TA45).
// Ištrintos žinutės tekstas į naršyklę nesiunčiamas – rodoma tik „Žinutė ištrinta“.
import "server-only";
import { sukurtiSupabase } from "@/lib/supabase/server";

export type Zinute = {
  id: string;
  autoriusId: string;
  /** null – žinutė ištrinta. */
  tekstas: string | null;
  issiusta: string;
};

export async function pokalbioZinutes(kelionesId: string): Promise<Zinute[]> {
  const supabase = await sukurtiSupabase();
  const { data, error } = await supabase
    .from("pokalbio_zinute")
    .select("id, autorius_id, tekstas, issiusta, busena")
    .eq("kelione_id", kelionesId)
    .order("issiusta")
    .order("id");
  if (error) throw new Error(`Nepavyko gauti žinučių: ${error.message}`);
  return (data ?? []).map((z) => ({
    id: z.id,
    autoriusId: z.autorius_id,
    tekstas: z.busena === "istrinta" ? null : z.tekstas,
    issiusta: z.issiusta,
  }));
}
