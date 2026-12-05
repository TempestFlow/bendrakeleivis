"use server";

// Pokalbio serverio veiksmai (R8.1, R8.2). Teises dar kartą tikrina RLS: rašyti gali tik
// aktyvūs nariai savo vardu, „ištrinti“ (būsena „istrinta“) – tik savo žinutę, o užbaigtoje
// kelionėje DB trigeris neleidžia nieko keisti (N12.3, N12.4). Žinutėms el. laiškai nesiunčiami (P3).
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "@/lib/schemos/zod";
import { t } from "@/lib/i18n";
import { dbKlaida } from "@/lib/klaidos";
import { gautiPrisijungusi } from "@/lib/naudotojas";
import { zinutesSchema } from "@/lib/schemos/zinute";
import { sukurtiSupabase } from "@/lib/supabase/server";
import type { MygtukoRezultatas } from "@/lib/veiksmai/rezultatas";

async function naudotojas() {
  const n = await gautiPrisijungusi();
  if (!n || n.busena !== "aktyvi") redirect("/prisijungti");
  return n;
}

/** Ar naudotojas yra aktyvus kelionės narys (ta pati DB funkcija, kurią naudoja RLS). */
async function arNarys(kelionesId: string): Promise<boolean> {
  const supabase = await sukurtiSupabase();
  const { data } = await supabase.rpc("yra_narys", { p_kelione_id: kelionesId });
  return data === true;
}

function atnaujinti(kelionesId: string) {
  revalidatePath(`/keliones/${kelionesId}`, "layout");
  revalidatePath("/keliones");
}

/**
 * Nauja žinutė. Jos id sugeneruoja naršyklė (vieną kartą kiekvienai žinutei), todėl jei ta pati
 * užklausa ateina du kartus, antra žinutė nesukuriama: DB grąžina pirminio rakto pažeidimą
 * (23505), kurį laikome sėkme (N11.4).
 */
export async function siustiZinute(kelionesId: string, id: string, tekstas: string): Promise<MygtukoRezultatas> {
  await naudotojas();
  const tikrinimas = zinutesSchema.safeParse({ id, kelionesId, tekstas });
  if (!tikrinimas.success) return { ok: false, klaida: tikrinimas.error.issues[0]?.message ?? t("pokalbis.nepavykoIssiusti") };
  if (!(await arNarys(kelionesId))) return { ok: false, klaida: t("dbKlaidos.kelione_nerasta") };

  const supabase = await sukurtiSupabase();
  const { error } = await supabase
    .from("pokalbio_zinute")
    .insert({ id: tikrinimas.data.id, kelione_id: kelionesId, tekstas: tikrinimas.data.tekstas });
  if (error && error.code !== "23505") {
    return { ok: false, klaida: error.code === "42501" ? t("dbKlaidos.kelione_nerasta") : dbKlaida(error) };
  }

  atnaujinti(kelionesId);
  return { ok: true, pranesimas: "" };
}

/** „Ištrinti“ savo žinutę: eilutė lieka su būsena „istrinta“ (N6.4), kiti mato „Žinutė ištrinta“. */
export async function istrintiZinute(kelionesId: string, id: string): Promise<MygtukoRezultatas> {
  const n = await naudotojas();
  if (!z.uuid().safeParse(kelionesId).success || !z.uuid().safeParse(id).success) {
    return { ok: false, klaida: t("bendra.nepavykoIssaugoti") };
  }
  const supabase = await sukurtiSupabase();
  // Ištrinti galima tik savo žinutę
  const { data: zinute } = await supabase.from("pokalbio_zinute").select("autorius_id").eq("id", id).eq("kelione_id", kelionesId).maybeSingle();
  if (!zinute || zinute.autorius_id !== n.id) return { ok: false, klaida: t("pokalbis.tikSavo") };

  // RLS leidžia keisti tik savo matomą žinutę – svetimos tiesiog neatnaujinamos (0 eilučių)
  const { data, error } = await supabase
    .from("pokalbio_zinute")
    .update({ busena: "istrinta" })
    .eq("id", id)
    .eq("kelione_id", kelionesId)
    .select("id");
  if (error) return { ok: false, klaida: dbKlaida(error) };
  if (!data?.length) return { ok: false, klaida: t("pokalbis.tikSavo") };

  atnaujinti(kelionesId);
  return { ok: true, pranesimas: t("pokalbis.istrinta") };
}
