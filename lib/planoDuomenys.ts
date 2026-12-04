// Kelionės dienų plano įrašai (skaitoma naudotojo vardu – RLS leidžia tik nariams).
import "server-only";
import { laikoTekstas, type PlanoIrasas } from "@/lib/planas";
import { sukurtiSupabase } from "@/lib/supabase/server";

type IrasasDb = {
  id: string;
  diena: number;
  eiles_nr: number;
  vieta: string;
  laikas: string | null;
  pasiulymas: { autorius_id: string; platuma: number | null; ilguma: number | null } | null;
};

export async function planoIrasai(kelionesId: string): Promise<PlanoIrasas[]> {
  const supabase = await sukurtiSupabase();
  const { data, error } = await supabase
    .from("dienu_plano_irasas")
    .select("id, diena, eiles_nr, vieta, laikas, pasiulymas(autorius_id, platuma, ilguma)")
    .eq("kelione_id", kelionesId)
    .order("diena")
    .order("eiles_nr");
  if (error) throw new Error(`Nepavyko gauti dienų plano: ${error.message}`);
  return ((data ?? []) as unknown as IrasasDb[]).map((x) => ({
    id: x.id,
    diena: x.diena,
    eilesNr: x.eiles_nr,
    vieta: x.vieta,
    laikas: laikoTekstas(x.laikas),
    autoriusId: x.pasiulymas?.autorius_id ?? null,
    platuma: x.pasiulymas?.platuma ?? null,
    ilguma: x.pasiulymas?.ilguma ?? null,
  }));
}
