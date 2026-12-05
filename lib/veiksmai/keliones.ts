"use server";

// Kelionių serverio veiksmai (R2.1, R2.3, R3.1–R3.3, P5). Kiekvienas veiksmas pats patikrina
// duomenis ir teises; galutinai teises dar kartą patikrina RLS ir DB funkcijos (N12.3, N12.4).
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "@/lib/schemos/zod";
import { svetainesAdresas } from "@/lib/aplinka";
import { t } from "@/lib/i18n";
import { dbKlaida } from "@/lib/klaidos";
import { kelionesSuvestine } from "@/lib/keliones";
import { kodasIsTeksto, sukurtiKvietimoKoda } from "@/lib/kvietimoKodas";
import { kvietimoLaiskas } from "@/lib/laiskai";
import { gautiPrisijungusi } from "@/lib/naudotojas";
import { siustiLaiska } from "@/lib/pastas";
import { balsuojamiPasiulymai, laiskuIspejimas, pranestiApieRezultatus } from "@/lib/pranesimai";
import { kvietimoElPastoSchema, naujosKelionesSchema, rezervacijosSchema } from "@/lib/schemos/kelione";
import { laukuKlaidos } from "@/lib/schemos/paskyra";
import { sukurtiSupabase } from "@/lib/supabase/server";
import type { FormosBusena } from "@/lib/veiksmai/paskyros";

/** Mygtuko veiksmo rezultatas (be formos): pavyko arba klaidos tekstas. */
export type VeiksmoRezultatas = { ok: true; ispejimas?: string } | { ok: false; klaida: string };

/** Kvietimo formai – dar ir įspėjimas, jei kvietimas sukurtas, bet laiško išsiųsti nepavyko (N7.4). */
export type KvietimoBusena = FormosBusena & { ispejimas?: string };

const nepavyko = (): VeiksmoRezultatas => ({ ok: false, klaida: t("bendra.nepavykoIssaugoti") });
const idSchema = z.uuid();

function tekstas(formData: FormData, laukas: string): string {
  const reiksme = formData.get(laukas);
  return typeof reiksme === "string" ? reiksme : "";
}

/** Prisijungęs aktyvus naudotojas (kitaip – į prisijungimo langą). */
async function naudotojas() {
  const n = await gautiPrisijungusi();
  if (!n || n.busena !== "aktyvi") redirect("/prisijungti");
  return n;
}

/**
 * Planuojama kelionė, kurios organizatorius yra naudotojas (kitaip – null). Antras teisių lygis
 * (serverio veiksmas): organizatoriaus veiksmus dar kartą tikrina RLS ir DB funkcijos.
 */
async function organizatoriausKelione(naudotojasId: string, kelionesId: string) {
  if (!idSchema.safeParse(kelionesId).success) return null;
  const suvestine = await kelionesSuvestine(naudotojasId, kelionesId);
  return suvestine && suvestine.manoRole === "organizatorius" && suvestine.kelione.busena === "planuojama" ? suvestine : null;
}

const neOrganizatorius = (): VeiksmoRezultatas => ({ ok: false, klaida: t("dbKlaidos.ne_organizatorius") });

/** Unikalumo pažeidimas (23505) – toks įrašas jau yra (dvi vienu metu atėjusios užklausos, N11.4). */
const arDublikatas = (klaida: { code?: string } | null) => klaida?.code === "23505";

/** Po pakeitimo atnaujinami kelionės langai (su antrašte ir skaitikliais) ir „Mano kelionės“. */
function atnaujinti(kelionesId: string) {
  revalidatePath(`/keliones/${kelionesId}`, "layout");
  revalidatePath("/keliones");
}

// ---------------------------------------------------------------------
// Nauja kelionė ir prisijungimas kodu
// ---------------------------------------------------------------------

export async function sukurtiKelione(_ankstesne: FormosBusena, formData: FormData): Promise<FormosBusena> {
  const n = await naudotojas();
  // Administratorius kelionėse nedalyvauja (tai tikrina ir DB funkcija)
  if (n.sistemosRole === "administratorius") return { bendraKlaida: t("dbKlaidos.administratorius") };
  const tikrinimas = naujosKelionesSchema.safeParse({
    pavadinimas: tekstas(formData, "pavadinimas"),
    kryptis: tekstas(formData, "kryptis"),
    pradzia: tekstas(formData, "pradzia"),
    pabaiga: tekstas(formData, "pabaiga"),
  });
  if (!tikrinimas.success) return { klaidos: laukuKlaidos(tikrinimas.error) };
  const { pavadinimas, kryptis, pradzia, pabaiga } = tikrinimas.data;

  const supabase = await sukurtiSupabase();

  // Dvigubas pateikimas (N11.4): tos pačios kelionės antrą kartą nekuriame
  const { data: organizuojamos } = await supabase
    .from("kelione")
    .select("pavadinimas")
    .eq("organizatorius_id", n.id)
    .eq("busena", "planuojama");
  if ((organizuojamos ?? []).some((k) => k.pavadinimas.toLocaleLowerCase("lt") === pavadinimas.toLocaleLowerCase("lt"))) {
    return { klaidos: { pavadinimas: t("naujaKelione.jauYra") } };
  }

  const { data: kelionesId, error } = await supabase.rpc("sukurti_kelione", {
    p_pavadinimas: pavadinimas,
    p_kryptis: kryptis,
    p_pradzios_data: pradzia,
    p_pabaigos_data: pabaiga,
  });
  if (error || !kelionesId) {
    if (error?.hint === "datos_atvirkscios") return { klaidos: { pabaiga: t("naujaKelione.pabaigaAnkstesne") } };
    if (arDublikatas(error)) return { klaidos: { pavadinimas: t("naujaKelione.jauYra") } };
    return { bendraKlaida: dbKlaida(error) };
  }

  // Iškart sukuriama bendra kvietimo nuoroda (taisyklė 6). Jei nepavyktų – apžvalgoje
  // organizatorius ją susikurs mygtuku „Sukurti naują nuorodą“.
  const kvietimas = await supabase.from("kvietimas").insert({ kelione_id: kelionesId, kodas: sukurtiKvietimoKoda() });
  if (kvietimas.error) console.error("Kvietimo nuorodos sukurti nepavyko:", kvietimas.error.message);

  revalidatePath("/keliones");
  redirect(`/keliones/${kelionesId}?pranesimas=kelioneSukurta`);
}

export async function prisijungtiKodu(_ankstesne: FormosBusena, formData: FormData): Promise<FormosBusena> {
  const n = await naudotojas();
  if (n.sistemosRole === "administratorius") return { bendraKlaida: t("dbKlaidos.administratorius") };
  const kodas = kodasIsTeksto(tekstas(formData, "kodas"));
  if (!kodas) return { klaidos: { kodas: t("keliones.kodasNeteisingas") } };

  const supabase = await sukurtiSupabase();
  const { data: kelionesId, error } = await supabase.rpc("prisijungti_pagal_kvietima", { p_kodas: kodas });
  if (error?.hint === "pasalintas") return { klaidos: { kodas: t("dbKlaidos.pasalintas") } };
  if (error || !kelionesId) return { klaidos: { kodas: t("keliones.kodasNegalioja") } };

  atnaujinti(kelionesId);
  redirect(`/keliones/${kelionesId}?pranesimas=prisijungtaPrieKeliones`);
}

// ---------------------------------------------------------------------
// Kvietimai (R3.1)
// ---------------------------------------------------------------------

/** Nauja bendra kvietimo nuoroda (kai ankstesnė nebegalioja). */
export async function sukurtiKvietimoNuoroda(kelionesId: string): Promise<VeiksmoRezultatas> {
  const n = await naudotojas();
  if (!(await organizatoriausKelione(n.id, kelionesId))) return neOrganizatorius();
  const supabase = await sukurtiSupabase();
  // RLS dar kartą leidžia tik organizatoriui, trigeris – tik planuojamoje kelionėje
  const { error } = await supabase.from("kvietimas").insert({ kelione_id: kelionesId, kodas: sukurtiKvietimoKoda() });
  if (error) return { ok: false, klaida: dbKlaida(error) };
  atnaujinti(kelionesId);
  return { ok: true };
}

/** Kvietimas el. paštu: sukuriamas (arba pakartotinai panaudojamas) kvietimas ir siunčiamas laiškas. */
export async function siustiKvietima(_ankstesne: KvietimoBusena, formData: FormData): Promise<KvietimoBusena> {
  const n = await naudotojas();
  const kelionesId = tekstas(formData, "kelionesId");
  const tikrinimas = kvietimoElPastoSchema.safeParse({ elPastas: tekstas(formData, "elPastas") });
  if (!tikrinimas.success) return { klaidos: laukuKlaidos(tikrinimas.error) };
  const { elPastas } = tikrinimas.data;

  const suvestine = await organizatoriausKelione(n.id, kelionesId);
  if (!suvestine) return { bendraKlaida: t("dbKlaidos.ne_organizatorius") };

  const supabase = await sukurtiSupabase();

  // Jau aktyvus narys – kviesti nereikia; pašalintam nariui reikia naujo kvietimo
  const { data: nariai } = await supabase
    .from("naryste")
    .select("busena, naudotojas(el_pastas)")
    .eq("kelione_id", kelionesId);
  const narystes = (nariai ?? []) as unknown as { busena: string; naudotojas: { el_pastas: string | null } | null }[];
  const sioAdreso = narystes.find((eil) => eil.naudotojas?.el_pastas === elPastas);
  if (sioAdreso?.busena === "aktyvi") return { klaidos: { elPastas: t("pakviesti.jauNarys") } };
  const pasalintas = sioAdreso?.busena === "pasalintas";

  // Tam pačiam adresui dar galiojantis kvietimas naudojamas iš naujo – antro įrašo nekuriame (N11.4).
  // Pašalintam nariui – visada naujas: grįžti jis gali tik pagal kvietimą, sukurtą po jo
  // prisijungimo (taisyklė 8, DB funkcija prisijungti_pagal_kvietima).
  const { data: esamas } = pasalintas ? { data: null } : await supabase
    .from("kvietimas")
    .select("kodas, galiojimo_data")
    .eq("kelione_id", kelionesId)
    .eq("el_pastas", elPastas)
    .gt("galiojimo_data", new Date().toISOString())
    .order("galiojimo_data", { ascending: false })
    .limit(1)
    .maybeSingle();
  let kvietimas = esamas;
  if (!kvietimas) {
    const { data, error } = await supabase
      .from("kvietimas")
      .insert({ kelione_id: kelionesId, kodas: sukurtiKvietimoKoda(), el_pastas: elPastas })
      .select("kodas, galiojimo_data")
      .single();
    if (error || !data) return { bendraKlaida: dbKlaida(error) };
    kvietimas = data;
  }

  const nuoroda = `${svetainesAdresas()}/k/${kvietimas.kodas}`;
  const issiusta = await siustiLaiska(
    elPastas,
    kvietimoLaiskas({ organizatorius: n.vardas, pavadinimas: suvestine.kelione.pavadinimas, nuoroda, galiojaIki: kvietimas.galiojimo_data }),
  );
  atnaujinti(kelionesId);
  if (!issiusta) return { ispejimas: t("pakviesti.laiskoNepavyko", { nuoroda }) };
  return { pranesimas: t("pakviesti.issiusta", { elPastas }) };
}

// ---------------------------------------------------------------------
// Rezervacijų nuorodos (P5)
// ---------------------------------------------------------------------

export async function pridetiRezervacija(_ankstesne: FormosBusena, formData: FormData): Promise<FormosBusena> {
  const n = await naudotojas();
  const kelionesId = tekstas(formData, "kelionesId");
  if (!(await organizatoriausKelione(n.id, kelionesId))) return { bendraKlaida: t("dbKlaidos.ne_organizatorius") };
  const tikrinimas = rezervacijosSchema.safeParse({
    pavadinimas: tekstas(formData, "pavadinimas"),
    nuoroda: tekstas(formData, "nuoroda"),
  });
  if (!tikrinimas.success) return { klaidos: laukuKlaidos(tikrinimas.error) };
  const { pavadinimas, nuoroda } = tikrinimas.data;

  const supabase = await sukurtiSupabase();
  const { data: tokia } = await supabase
    .from("rezervacijos_nuoroda")
    .select("id")
    .eq("kelione_id", kelionesId)
    .eq("nuoroda", nuoroda)
    .limit(1);
  if (tokia?.length) return { klaidos: { nuoroda: t("rezervacijos.jauYra") } };

  // RLS: pridėti gali tik organizatorius (dalyvio užklausa atmetama)
  const { error } = await supabase.from("rezervacijos_nuoroda").insert({ kelione_id: kelionesId, pavadinimas, nuoroda });
  if (arDublikatas(error)) return { klaidos: { nuoroda: t("rezervacijos.jauYra") } };
  if (error) {
    return { bendraKlaida: error.code === "42501" ? t("dbKlaidos.ne_organizatorius") : dbKlaida(error) };
  }
  atnaujinti(kelionesId);
  return { pranesimas: t("rezervacijos.prideta") };
}

export async function pasalintiRezervacija(kelionesId: string, rezervacijosId: string): Promise<VeiksmoRezultatas> {
  const n = await naudotojas();
  if (!idSchema.safeParse(rezervacijosId).success) return nepavyko();
  if (!(await organizatoriausKelione(n.id, kelionesId))) return neOrganizatorius();
  const supabase = await sukurtiSupabase();
  const { data, error } = await supabase
    .from("rezervacijos_nuoroda")
    .delete()
    .eq("id", rezervacijosId)
    .eq("kelione_id", kelionesId)
    .select("id");
  if (error) return { ok: false, klaida: dbKlaida(error) };
  // RLS netinkamam naudotojui tiesiog nieko neištrina – tai irgi nesėkmė
  if (!data?.length) return { ok: false, klaida: t("dbKlaidos.ne_organizatorius") };
  atnaujinti(kelionesId);
  return { ok: true };
}

// ---------------------------------------------------------------------
// Nariai ir kelionės užbaigimas (R3.3, R2.3)
// ---------------------------------------------------------------------

export async function pasalintiNari(kelionesId: string, naudotojasId: string): Promise<VeiksmoRezultatas> {
  const n = await naudotojas();
  if (!idSchema.safeParse(naudotojasId).success) return nepavyko();
  if (!(await organizatoriausKelione(n.id, kelionesId))) return neOrganizatorius();
  // Pašalinus nebalsavusį narį balsavimas gali baigtis (taisyklė 12) – tada pranešama el. paštu
  const balsuojami = await balsuojamiPasiulymai([kelionesId]);
  const supabase = await sukurtiSupabase();
  // Funkcija pati tikrina: tik organizatorius, ne save, narys atsiskaitęs (balansas 0, nėra laukiančių atsiskaitymų)
  const { error } = await supabase.rpc("pasalinti_nari", { p_kelione_id: kelionesId, p_naudotojas_id: naudotojasId });
  if (error) return { ok: false, klaida: dbKlaida(error) };
  atnaujinti(kelionesId);
  return { ok: true, ispejimas: laiskuIspejimas(await pranestiApieRezultatus(balsuojami)) };
}

export async function uzbaigtiKelione(kelionesId: string): Promise<VeiksmoRezultatas> {
  const n = await naudotojas();
  if (!(await organizatoriausKelione(n.id, kelionesId))) return neOrganizatorius();
  const supabase = await sukurtiSupabase();
  const { error } = await supabase.rpc("uzbaigti_kelione", { p_kelione_id: kelionesId });
  if (error) return { ok: false, klaida: dbKlaida(error) };
  atnaujinti(kelionesId);
  return { ok: true };
}
