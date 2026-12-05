"use server";

// Išlaidų ir atsiskaitymų serverio veiksmai (R6.1, R6.2, R7.1, R7.2).
// Veiksmas patikrina duomenis ir teises, o galutinai jas dar kartą tikrina DB funkcijos
// issaugoti_islaida, pazymeti_atsiskaityma, atsakyti_i_atsiskaityma ir RLS politikos (N12.3, N12.4).
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "@/lib/schemos/zod";
import { t } from "@/lib/i18n";
import { dbKlaida } from "@/lib/klaidos";
import { kelionesSuvestine } from "@/lib/keliones";
import { islaiduDuomenys } from "@/lib/islaiduDuomenys";
import { nariuTvarka, nuskaitytiSuma } from "@/lib/islaidos";
import { gautiPrisijungusi } from "@/lib/naudotojas";
import { laiskuIspejimas, pranestiApieAtsiskaityma } from "@/lib/pranesimai";
import { islaidosLaukai, islaidosSchema } from "@/lib/schemos/islaida";
import { laukuKlaidos } from "@/lib/schemos/paskyra";
import { balansaiCentais, likoPazymeti, pervedimai } from "@/lib/skolos";
import { suma as eurais } from "@/lib/formatai";
import { sukurtiSupabase } from "@/lib/supabase/server";
import type { FormosBusena } from "@/lib/veiksmai/paskyros";
import type { MygtukoRezultatas } from "@/lib/veiksmai/rezultatas";

const idSchema = z.uuid();
const nepavyko = (): MygtukoRezultatas => ({ ok: false, klaida: t("bendra.nepavykoIssaugoti") });

async function naudotojas() {
  const n = await gautiPrisijungusi();
  if (!n || n.busena !== "aktyvi") redirect("/prisijungti");
  return n;
}

/** Planuojama kelionė, kurios aktyvus narys yra naudotojas (kitaip – null). */
async function planuojamaKelione(naudotojasId: string, kelionesId: string) {
  if (!idSchema.safeParse(kelionesId).success) return null;
  const suvestine = await kelionesSuvestine(naudotojasId, kelionesId);
  return suvestine && suvestine.kelione.busena === "planuojama" ? suvestine : null;
}

function atnaujinti(kelionesId: string) {
  revalidatePath(`/keliones/${kelionesId}`, "layout");
  revalidatePath("/keliones");
}

// DB klaidos raktas → formos laukas, prie kurio rodoma klaida
const KLAIDU_LAUKAI: Record<string, string> = {
  netinkama_suma: "suma",
  nera_aprasymo: "aprasymas",
  netinkamas_moketojas: "mokejoId",
  nera_dalyviu: "dalyviai",
  netinkami_dalyviai: "dalyviai",
};

// ---------------------------------------------------------------------
// Išlaida: nauja, keitimas, ištrynimas (R6.1, R6.2)
// ---------------------------------------------------------------------

/**
 * Nauja arba pakeista išlaida. Išlaidos id sugeneruoja forma (vieną kartą), todėl
 * pakartotinis pateikimas tos pačios išlaidos nedubliuoja (N11.4, TA52).
 * Išlaida ir jos dalys įrašomos vienoje DB transakcijoje (N6.2).
 */
export async function issaugotiIslaida(_ankstesne: FormosBusena, formData: FormData): Promise<FormosBusena> {
  const n = await naudotojas();
  const kelionesId = String(formData.get("kelionesId") ?? "");
  const suvestine = await planuojamaKelione(n.id, kelionesId);
  if (!suvestine) return { bendraKlaida: t("dbKlaidos.kelione_nerasta") };

  const tikrinimas = islaidosSchema.safeParse(islaidosLaukai(formData));
  if (!tikrinimas.success) return { klaidos: laukuKlaidos(tikrinimas.error) };
  const d = tikrinimas.data;

  // Keičiant – išlaida turi egzistuoti ir būti mano įvesta (R6.2; DB tikrina dar kartą)
  if (formData.get("keiciama") === "1") {
    const { islaidos } = await islaiduDuomenys(kelionesId);
    const sena = islaidos.find((x) => x.id === d.id);
    if (!sena) return { bendraKlaida: t("dbKlaidos.islaida_nerasta") };
    if (sena.ivedeId !== n.id) return { bendraKlaida: t("dbKlaidos.ne_jusu_islaida") };
  }

  const supabase = await sukurtiSupabase();
  const { error } = await supabase.rpc("issaugoti_islaida", {
    p_islaida_id: d.id,
    p_kelione_id: kelionesId,
    p_mokejo_id: d.mokejoId,
    p_suma: d.suma / 100,
    p_aprasymas: d.aprasymas,
    p_data: d.data,
    p_dalyviai: d.dalyviai,
  });
  if (error) {
    const laukas = error.hint ? KLAIDU_LAUKAI[error.hint] : undefined;
    return laukas ? { klaidos: { [laukas]: dbKlaida(error) } } : { bendraKlaida: dbKlaida(error) };
  }

  atnaujinti(kelionesId);
  // Forma uždaroma: grįžtama į sąrašą, kur parodomas „Išlaida išsaugota“
  redirect(`/keliones/${kelionesId}/islaidos?pranesimas=islaidaIssaugota`);
}

/** Išlaidą ištrina tik ją įvedęs narys (R6.2). Dalys ištrinamos kartu (ON DELETE CASCADE). */
export async function istrintiIslaida(kelionesId: string, islaidosId: string): Promise<MygtukoRezultatas> {
  const n = await naudotojas();
  if (!idSchema.safeParse(islaidosId).success) return nepavyko();
  if (!(await planuojamaKelione(n.id, kelionesId))) return { ok: false, klaida: t("dbKlaidos.kelione_nerasta") };

  const supabase = await sukurtiSupabase();
  // RLS leidžia ištrinti tik savo įvestą išlaidą; svetimos eilutės tiesiog neištrinamos
  const { data, error } = await supabase.from("islaida").delete().eq("id", islaidosId).eq("kelione_id", kelionesId).select("id");
  if (error) return { ok: false, klaida: dbKlaida(error) };
  if (!data || data.length === 0) return { ok: false, klaida: t("dbKlaidos.ne_jusu_islaida") };

  atnaujinti(kelionesId);
  return { ok: true, pranesimas: t("islaidos.istrinta") };
}

// ---------------------------------------------------------------------
// Atsiskaitymai (R7.1, R7.2)
// ---------------------------------------------------------------------

/**
 * „Pažymėti, kad grąžinau“: skolininkas pažymi grąžintą sumą (galima dalis).
 * Riba (taisyklė 16): suma ≤ siūlomas pervedimas minus to paties skolininko tam pačiam
 * gavėjui laukiantys atsiskaitymai. Pervedimai perskaičiuojami čia pat iš DB duomenų.
 */
export async function pazymetiGrazinima(
  kelionesId: string,
  gavejasId: string,
  sumaTekstas: string,
  atsiskaitymoId: string,
): Promise<MygtukoRezultatas> {
  const n = await naudotojas();
  if (!idSchema.safeParse(gavejasId).success || !idSchema.safeParse(atsiskaitymoId).success) return nepavyko();
  const suvestine = await planuojamaKelione(n.id, kelionesId);
  if (!suvestine) return { ok: false, klaida: t("dbKlaidos.kelione_nerasta") };

  const supabase = await sukurtiSupabase();
  // Dvigubas pateikimas (N11.4): šis atsiskaitymas jau įrašytas – antro nekuriame
  const { data: jauYra } = await supabase.from("atsiskaitymas").select("id").eq("id", atsiskaitymoId).maybeSingle();
  if (jauYra) return { ok: true, pranesimas: t("islaidos.pazymeta") };

  const centai = nuskaitytiSuma(sumaTekstas);
  if (centai === null || centai <= 0) return { ok: false, klaida: t("islaidos.forma.iveskiteSuma") };

  const { islaidos, atsiskaitymai } = await islaiduDuomenys(kelionesId);
  const tvarka = nariuTvarka(suvestine.nariai).map((x) => x.naudotojasId);
  const balansai = balansaiCentais(tvarka, islaidos, atsiskaitymai);
  const pervedimas = pervedimai(balansai, tvarka).find((p) => p.isId === n.id && p.kamId === gavejasId);
  const liko = likoPazymeti(pervedimas, atsiskaitymai);
  if (centai > liko) return { ok: false, klaida: t("islaidos.per_didele", { suma: eurais(liko / 100) }) };

  const { error } = await supabase.rpc("pazymeti_atsiskaityma", {
    p_kelione_id: kelionesId,
    p_gavejas_id: gavejasId,
    p_suma: centai / 100,
    p_id: atsiskaitymoId,
  });
  if (error) return { ok: false, klaida: dbKlaida(error) };

  // Gavėjui pranešama varpeliu, skirtuko „Išlaidos“ skaitikliu ir el. laišku (P3)
  atnaujinti(kelionesId);
  const pavyko = await pranestiApieAtsiskaityma(atsiskaitymoId, "pazymetas");
  return { ok: true, pranesimas: t("islaidos.pazymeta"), ispejimas: laiskuIspejimas(pavyko) };
}

/** Patvirtinti arba atmesti gali TIK pinigų gavėjas (R7.2; tikrina DB funkcija). */
export async function atsakytiIAtsiskaityma(kelionesId: string, atsiskaitymoId: string, patvirtinti: boolean): Promise<MygtukoRezultatas> {
  await naudotojas();
  if (!idSchema.safeParse(kelionesId).success || !idSchema.safeParse(atsiskaitymoId).success) return nepavyko();

  const supabase = await sukurtiSupabase();
  const { error } = await supabase.rpc("atsakyti_i_atsiskaityma", {
    p_atsiskaitymas_id: atsiskaitymoId,
    p_patvirtinti: patvirtinti,
  });
  if (error) return { ok: false, klaida: dbKlaida(error) };

  // Mokėtojui – el. laiškas apie patvirtinimą ar atmetimą (P3)
  atnaujinti(kelionesId);
  const pavyko = await pranestiApieAtsiskaityma(atsiskaitymoId, patvirtinti ? "patvirtintas" : "atmestas");
  return { ok: true, pranesimas: t(patvirtinti ? "islaidos.patvirtintas" : "islaidos.atmestas"), ispejimas: laiskuIspejimas(pavyko) };
}
