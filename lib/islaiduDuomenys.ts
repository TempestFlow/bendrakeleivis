// Kelionės išlaidos su dalimis ir atsiskaitymai (skaitoma naudotojo vardu – RLS leidžia tik nariams).
// Sumos paverčiamos centais – toliau viskas skaičiuojama sveikaisiais skaičiais.
import "server-only";
import { centais, type Islaida } from "@/lib/islaidos";
import type { Atsiskaitymas } from "@/lib/skolos";
import { sukurtiSupabase } from "@/lib/supabase/server";

type IslaidaDb = {
  id: string;
  mokejo_id: string;
  ivede_id: string;
  suma: number | string;
  aprasymas: string;
  data: string;
  islaidos_dalis: { naudotojas_id: string; suma: number | string }[];
};

type AtsiskaitymasDb = {
  id: string;
  moketojas_id: string;
  gavejas_id: string;
  suma: number | string;
  busena: Atsiskaitymas["busena"];
  data: string;
};

export async function islaiduDuomenys(kelionesId: string): Promise<{ islaidos: Islaida[]; atsiskaitymai: Atsiskaitymas[] }> {
  const supabase = await sukurtiSupabase();
  const [islaidos, atsiskaitymai] = await Promise.all([
    supabase
      .from("islaida")
      .select("id, mokejo_id, ivede_id, suma, aprasymas, data, islaidos_dalis(naudotojas_id, suma)")
      .eq("kelione_id", kelionesId),
    supabase
      .from("atsiskaitymas")
      .select("id, moketojas_id, gavejas_id, suma, busena, data")
      .eq("kelione_id", kelionesId)
      .order("data"),
  ]);
  if (islaidos.error) throw new Error(`Nepavyko gauti išlaidų: ${islaidos.error.message}`);
  if (atsiskaitymai.error) throw new Error(`Nepavyko gauti atsiskaitymų: ${atsiskaitymai.error.message}`);

  return {
    // Naujausios viršuje; tos pačios dienos – pagal aprašymą lietuvių abėcėle (N1.3), kad tvarka nesikeistų
    islaidos: ((islaidos.data ?? []) as unknown as IslaidaDb[])
      .sort((a, b) => b.data.localeCompare(a.data) || a.aprasymas.localeCompare(b.aprasymas, "lt"))
      .map((x) => ({
        id: x.id,
        mokejoId: x.mokejo_id,
        ivedeId: x.ivede_id,
        centai: centais(x.suma),
        aprasymas: x.aprasymas,
        data: x.data,
        dalys: x.islaidos_dalis.map((d) => ({ naudotojasId: d.naudotojas_id, centai: centais(d.suma) })),
      })),
    atsiskaitymai: ((atsiskaitymai.data ?? []) as AtsiskaitymasDb[]).map((a) => ({
      id: a.id,
      moketojasId: a.moketojas_id,
      gavejasId: a.gavejas_id,
      centai: centais(a.suma),
      busena: a.busena,
      data: a.data,
    })),
  };
}
