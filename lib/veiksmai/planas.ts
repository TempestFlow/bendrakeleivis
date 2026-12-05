"use server";

// Dienų plano serverio veiksmai (R5.3). Keisti gali tik organizatorius planuojamoje kelionėje:
// tikrinama čia, o galutinai – RLS politikos ir DB funkcija `perrikiuoti_plana` (N12.3, N12.4).
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "@/lib/schemos/zod";
import { t } from "@/lib/i18n";
import { dbKlaida } from "@/lib/klaidos";
import { kelionesSuvestine } from "@/lib/keliones";
import { gautiPrisijungusi } from "@/lib/naudotojas";
import { dienomis, planoDienuSkaicius } from "@/lib/planas";
import { planoIrasai } from "@/lib/planoDuomenys";
import { planoIrasoSchema } from "@/lib/schemos/planas";
import { sukurtiSupabase } from "@/lib/supabase/server";
import type { MygtukoRezultatas } from "@/lib/veiksmai/rezultatas";

const idSchema = z.uuid();
const nepavyko = (): MygtukoRezultatas => ({ ok: false, klaida: t("bendra.nepavykoIssaugoti") });

/** Organizatoriaus planuojama kelionė arba klaidos rezultatas. */
async function tvarkoma(kelionesId: string) {
  const n = await gautiPrisijungusi();
  if (!n || n.busena !== "aktyvi") redirect("/prisijungti");
  if (!idSchema.safeParse(kelionesId).success) return null;
  const suvestine = await kelionesSuvestine(n.id, kelionesId);
  if (!suvestine || suvestine.kelione.busena !== "planuojama" || suvestine.manoRole !== "organizatorius") return null;
  return suvestine;
}

const neOrganizatorius = (): MygtukoRezultatas => ({ ok: false, klaida: t("dbKlaidos.ne_organizatorius") });

function atnaujinti(kelionesId: string) {
  revalidatePath(`/keliones/${kelionesId}`, "layout");
}

/** Naujas vienos dienos įrašų eiliškumas (po tempimo ar „Aukštyn“/„Žemyn“). */
export async function perrikiuotiDiena(kelionesId: string, diena: number, ids: string[]): Promise<MygtukoRezultatas> {
  if (!(await tvarkoma(kelionesId))) return neOrganizatorius();
  if (!Number.isInteger(diena) || diena < 1 || ids.length === 0 || !ids.every((id) => idSchema.safeParse(id).success)) return nepavyko();

  const supabase = await sukurtiSupabase();
  const { error } = await supabase.rpc("perrikiuoti_plana", { p_kelione_id: kelionesId, p_diena: diena, p_irasai: ids });
  if (error) return { ok: false, klaida: dbKlaida(error) };
  atnaujinti(kelionesId);
  return { ok: true, pranesimas: t("planas.issaugota") };
}

/** Įrašo diena ir laikas. Pakeitus dieną įrašas atsiduria naujos dienos gale. */
export async function keistiPlanoIrasa(
  kelionesId: string,
  id: string,
  laukai: { diena: string; laikas: string },
): Promise<MygtukoRezultatas & { klaidos?: Record<string, string> }> {
  const suvestine = await tvarkoma(kelionesId);
  if (!suvestine) return neOrganizatorius();
  if (!idSchema.safeParse(id).success) return nepavyko();

  const irasai = await planoIrasai(kelionesId);
  const irasas = irasai.find((x) => x.id === id);
  if (!irasas) return { ok: false, klaida: t("dbKlaidos.iraso_nera") };

  const dienuSkaicius = planoDienuSkaicius(suvestine.kelione, irasai, suvestine.pasiulymai);
  const tikrinimas = planoIrasoSchema(dienuSkaicius).safeParse(laukai);
  if (!tikrinimas.success) {
    const klaidos: Record<string, string> = {};
    for (const p of tikrinimas.error.issues) klaidos[String(p.path[0])] ??= p.message;
    return { ok: false, klaida: Object.values(klaidos)[0], klaidos };
  }
  const { diena, laikas } = tikrinimas.data;
  const supabase = await sukurtiSupabase();

  if (diena !== irasas.diena) {
    const naujosDienos = dienomis(irasai, Math.max(dienuSkaicius, diena))[diena - 1].irasai.map((x) => x.id);
    const { error } = await supabase.rpc("perrikiuoti_plana", { p_kelione_id: kelionesId, p_diena: diena, p_irasai: [...naujosDienos, id] });
    if (error) return { ok: false, klaida: dbKlaida(error) };
  }
  const { data, error } = await supabase.from("dienu_plano_irasas").update({ laikas }).eq("id", id).select("id");
  if (error) return { ok: false, klaida: dbKlaida(error) };
  if (!data?.length) return { ok: false, klaida: t("dbKlaidos.iraso_nera") };

  atnaujinti(kelionesId);
  return { ok: true, pranesimas: t("planas.issaugota") };
}

/** Veikla pašalinama iš plano (R5.3); pasiūlymas lieka „priimtas“. */
export async function pasalintiPlanoIrasa(kelionesId: string, id: string): Promise<MygtukoRezultatas> {
  if (!(await tvarkoma(kelionesId))) return neOrganizatorius();
  if (!idSchema.safeParse(id).success) return nepavyko();
  const supabase = await sukurtiSupabase();
  const { data, error } = await supabase.from("dienu_plano_irasas").delete().eq("id", id).eq("kelione_id", kelionesId).select("id");
  if (error) return { ok: false, klaida: dbKlaida(error) };
  if (!data?.length) return { ok: false, klaida: t("dbKlaidos.iraso_nera") };
  atnaujinti(kelionesId);
  return { ok: true, pranesimas: t("planas.pasalinta") };
}
