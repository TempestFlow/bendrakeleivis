"use server";

// Pasiūlymų ir balsavimo serverio veiksmai (R4.1, R4.3–R4.5). Veiksmai patikrina duomenis ir teises,
// o galutinai jas dar kartą tikrina RLS politikos ir DB funkcijos `balsuoti`,
// `pasirinkti_lygiuju_varianta` (N12.3, N12.4). Balsavimo rezultatą nustato duomenų bazė.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { arIsrinkta } from "@/lib/demesys";
import { t } from "@/lib/i18n";
import { dbKlaida } from "@/lib/klaidos";
import { kelionesSuvestine } from "@/lib/keliones";
import { gautiPrisijungusi } from "@/lib/naudotojas";
import { pasiulymoLaukai, pasiulymoSchema, type PasiulymoDuomenys } from "@/lib/schemos/pasiulymas";
import { laukuKlaidos } from "@/lib/schemos/paskyra";
import { sukurtiSupabase } from "@/lib/supabase/server";
import type { FormosBusena } from "@/lib/veiksmai/paskyros";

/** Mygtuko veiksmo rezultatas: trumpas pranešimas arba klaida. */
export type BalsavimoRezultatas = { ok: true; pranesimas: string } | { ok: false; klaida: string };

const idSchema = z.uuid();
const nepavyko = (): BalsavimoRezultatas => ({ ok: false, klaida: t("bendra.nepavykoIssaugoti") });

async function naudotojas() {
  const n = await gautiPrisijungusi();
  if (!n || n.busena !== "aktyvi") redirect("/prisijungti");
  return n;
}

function atnaujinti(kelionesId: string) {
  revalidatePath(`/keliones/${kelionesId}`, "layout");
  revalidatePath("/keliones");
}

/** Planuojama kelionė, kurios narys yra naudotojas (kitaip – null). */
async function planuojamaKelione(naudotojasId: string, kelionesId: string) {
  if (!idSchema.safeParse(kelionesId).success) return null;
  const suvestine = await kelionesSuvestine(naudotojasId, kelionesId);
  return suvestine && suvestine.kelione.busena === "planuojama" ? suvestine : null;
}

const vienodai = (a: string, b: string) => a.trim().toLocaleLowerCase("lt") === b.trim().toLocaleLowerCase("lt");

/** Laukas, prie kurio rodoma pasiūlymo klaida, pagal tipą. */
const reiksmesLaukas = (tipas: PasiulymoDuomenys["tipas"]) => (tipas === "vieta" ? "pavadinimas" : tipas === "kryptis" ? "miestas" : "pradzia");

// ---------------------------------------------------------------------
// Pasiūlymo pateikimas, keitimas, ištrynimas (R4.1, R4.3)
// ---------------------------------------------------------------------

export async function pateiktiPasiulyma(_ankstesne: FormosBusena, formData: FormData): Promise<FormosBusena> {
  const n = await naudotojas();
  const kelionesId = String(formData.get("kelionesId") ?? "");
  const suvestine = await planuojamaKelione(n.id, kelionesId);
  if (!suvestine) return { bendraKlaida: t("dbKlaidos.kelione_nerasta") };

  const tikrinimas = pasiulymoSchema.safeParse(pasiulymoLaukai(formData));
  if (!tikrinimas.success) return { klaidos: laukuKlaidos(tikrinimas.error) };
  const p = tikrinimas.data;

  // Kryptį ir datas siūlyti galima, kol jos neišrinktos (taisyklė 9; DB tikrina dar kartą)
  if (p.tipas !== "vieta" && arIsrinkta(suvestine.kelione, p.tipas)) {
    return { bendraKlaida: t(p.tipas === "kryptis" ? "dbKlaidos.kryptis_isrinkta" : "dbKlaidos.datos_isrinktos") };
  }

  // Dvigubas pateikimas (N11.4): toks pat balsuojamas pasiūlymas jau yra
  const dublikatas = suvestine.pasiulymai.some(
    (x) => x.busena === "balsuojama" && x.tipas === p.tipas && vienodai(x.reiksme, p.reiksme) && x.diena === p.diena,
  );
  if (dublikatas) return { klaidos: { [reiksmesLaukas(p.tipas)]: t("pasiulymai.jauYra") } };

  const supabase = await sukurtiSupabase();
  const { error } = await supabase.from("pasiulymas").insert({ kelione_id: kelionesId, ...p });
  if (error) return { bendraKlaida: dbKlaida(error) };

  // Nariams pranešama varpeliu ir skirtukų skaitikliais – jie skaičiuojami iš duomenų (P3)
  atnaujinti(kelionesId);
  return { pranesimas: t("pasiulymai.pateiktas") };
}

export async function keistiPasiulyma(_ankstesne: FormosBusena, formData: FormData): Promise<FormosBusena> {
  const n = await naudotojas();
  const kelionesId = String(formData.get("kelionesId") ?? "");
  const id = String(formData.get("id") ?? "");
  const suvestine = await planuojamaKelione(n.id, kelionesId);
  const esamas = suvestine?.pasiulymai.find((x) => x.id === id);
  // Keisti gali tik autorius, kol balsuojama (R4.3; RLS tikrina dar kartą)
  if (!suvestine || !esamas || esamas.autoriusId !== n.id || esamas.busena !== "balsuojama") {
    return { bendraKlaida: t("pasiulymai.keistiNebegalima") };
  }

  // Tipas nesikeičia – imamas iš esamo pasiūlymo
  const tikrinimas = pasiulymoSchema.safeParse({ ...pasiulymoLaukai(formData), tipas: esamas.tipas });
  if (!tikrinimas.success) return { klaidos: laukuKlaidos(tikrinimas.error) };
  const { tipas, ...laukai } = tikrinimas.data;

  const dublikatas = suvestine.pasiulymai.some(
    (x) => x.id !== id && x.busena === "balsuojama" && x.tipas === tipas && vienodai(x.reiksme, laukai.reiksme) && x.diena === laukai.diena,
  );
  if (dublikatas) return { klaidos: { [reiksmesLaukas(tipas)]: t("pasiulymai.jauYra") } };

  const supabase = await sukurtiSupabase();
  const { data, error } = await supabase.from("pasiulymas").update(laukai).eq("id", id).select("id");
  if (error) return { bendraKlaida: dbKlaida(error) };
  if (!data?.length) return { bendraKlaida: t("pasiulymai.keistiNebegalima") };

  atnaujinti(kelionesId);
  redirect(`/keliones/${kelionesId}/pasiulymai?pranesimas=pasiulymasPakeistas#p-${id}`);
}

/** „Ištrinti“ – pasiūlymas lieka su būsena „istrintas“ (N6.4). */
export async function pasalintiPasiulyma(kelionesId: string, id: string): Promise<BalsavimoRezultatas> {
  await naudotojas();
  if (!idSchema.safeParse(kelionesId).success || !idSchema.safeParse(id).success) return nepavyko();
  const supabase = await sukurtiSupabase();
  // RLS leidžia tik autoriui ir tik kol balsuojama – kitaip atnaujinama 0 eilučių
  const { data, error } = await supabase
    .from("pasiulymas")
    .update({ busena: "istrintas" })
    .eq("id", id)
    .eq("kelione_id", kelionesId)
    .select("id");
  if (error) return { ok: false, klaida: dbKlaida(error) };
  if (!data?.length) return { ok: false, klaida: t("pasiulymai.keistiNebegalima") };
  atnaujinti(kelionesId);
  return { ok: true, pranesimas: t("pasiulymai.pasalintas") };
}

// ---------------------------------------------------------------------
// Balsavimas (R4.4, R4.5) ir lygiosios
// ---------------------------------------------------------------------

/**
 * Balsas už vietą („uz“ / „pries“) arba už krypties ar datų variantą („uz“).
 * DB funkcija `balsuoti` įrašo balsą ir iškart perskaičiuoja rezultatą: grąžina naują būseną.
 */
export async function balsuoti(kelionesId: string, pasiulymasId: string, reiksme: "uz" | "pries"): Promise<BalsavimoRezultatas> {
  const n = await naudotojas();
  if (reiksme !== "uz" && reiksme !== "pries") return nepavyko();
  const suvestine = await planuojamaKelione(n.id, kelionesId);
  const p = suvestine?.pasiulymai.find((x) => x.id === pasiulymasId);
  if (!suvestine || !p) return { ok: false, klaida: t("dbKlaidos.pasiulymas_nerastas") };

  const supabase = await sukurtiSupabase();
  const { data: busena, error } = await supabase.rpc("balsuoti", { p_pasiulymas_id: pasiulymasId, p_reiksme: reiksme });
  if (error) return { ok: false, klaida: dbKlaida(error) };
  atnaujinti(kelionesId);

  if (p.tipas === "vieta") {
    if (busena === "priimtas") return { ok: true, pranesimas: t("pasiulymai.priimtasIPlana", { pavadinimas: p.reiksme }) };
    if (busena === "atmestas") return { ok: true, pranesimas: t("pasiulymai.atmestas", { pavadinimas: p.reiksme }) };
  } else if (busena === "priimtas") {
    return { ok: true, pranesimas: t(p.tipas === "kryptis" ? "pasiulymai.kryptisIsrinkta" : "pasiulymai.datosIsrinktos") };
  }
  return { ok: true, pranesimas: t("pasiulymai.balsasUzskaitytas") };
}

/** Lygiosios: organizatorius pasirenka vieną iš daugiausia balsų surinkusių variantų (taisyklė 11). */
export async function pasirinktiLygiuju(kelionesId: string, pasiulymasId: string): Promise<BalsavimoRezultatas> {
  const n = await naudotojas();
  const suvestine = await planuojamaKelione(n.id, kelionesId);
  const p = suvestine?.pasiulymai.find((x) => x.id === pasiulymasId);
  if (!suvestine || !p) return { ok: false, klaida: t("dbKlaidos.pasiulymas_nerastas") };
  if (suvestine.manoRole !== "organizatorius") return { ok: false, klaida: t("dbKlaidos.ne_organizatorius") };

  const supabase = await sukurtiSupabase();
  const { error } = await supabase.rpc("pasirinkti_lygiuju_varianta", { p_pasiulymas_id: pasiulymasId });
  if (error) return { ok: false, klaida: dbKlaida(error) };
  atnaujinti(kelionesId);
  return { ok: true, pranesimas: t(p.tipas === "kryptis" ? "pasiulymai.kryptisIsrinkta" : "pasiulymai.datosIsrinktos") };
}
