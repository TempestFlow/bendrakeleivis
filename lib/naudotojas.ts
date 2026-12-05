// Prisijungęs naudotojas serverio puslapiuose.
// React cache() – per vieną užklausą duomenų bazė klausiama tik kartą,
// net jei funkciją kviečia ir išdėstymas, ir puslapis.
import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { sukurtiSupabase } from "@/lib/supabase/server";

export type PrisijungesNaudotojas = {
  id: string;
  vardas: string;
  elPastas: string | null;
  sistemosRole: "naudotojas" | "administratorius";
  busena: "aktyvi" | "uzblokuota" | "istrinta";
  registracijosData: string;
  /** Ar paskyra turi slaptažodį (el. pašto tapatybę), ar tik „Google“. */
  turiSlaptazodi: boolean;
};

export const gautiPrisijungusi = cache(async (): Promise<PrisijungesNaudotojas | null> => {
  const supabase = await sukurtiSupabase();
  // getUser() kreipiasi į Auth tarnybą – taip sužinome ir tapatybes (el. paštas / „Google“)
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;

  const { data: eilute } = await supabase
    .from("naudotojas")
    .select("id, vardas, el_pastas, sistemos_role, busena, registracijos_data")
    .eq("id", data.user.id)
    .maybeSingle();
  if (!eilute) return null;

  return {
    id: eilute.id,
    vardas: eilute.vardas,
    elPastas: eilute.el_pastas,
    sistemosRole: eilute.sistemos_role,
    busena: eilute.busena,
    registracijosData: eilute.registracijos_data,
    turiSlaptazodi: (data.user.identities ?? []).some((i) => i.provider === "email"),
  };
});

/**
 * Puslapiams, kuriuos mato tik prisijungę. Neprisijungusį nukreipia į prisijungimą,
 * o užblokuotą (jo sesija dar gali galioti iki valandos) – atjungia.
 */
export async function reikalautiPrisijungimo(): Promise<PrisijungesNaudotojas> {
  const naudotojas = await gautiPrisijungusi();
  if (!naudotojas) redirect("/prisijungti");
  if (naudotojas.busena !== "aktyvi") redirect("/auth/atsijungti?klaida=uzblokuota");
  return naudotojas;
}

/** Tik administratoriui. Kitiems – „Puslapis nerastas“ (neatskleidžiame, kad toks puslapis yra). */
export async function reikalautiAdministratoriaus(): Promise<PrisijungesNaudotojas> {
  const naudotojas = await reikalautiPrisijungimo();
  if (naudotojas.sistemosRole !== "administratorius") notFound();
  return naudotojas;
}

/**
 * Dar neužbaigtos kelionės, kurias naudotojas organizuoja. Kol jų yra, paskyros
 * ištrinti negalima – kelionė liktų be organizatoriaus (sprendimas README).
 */
export async function organizuojamosKeliones(naudotojoId: string): Promise<string[]> {
  const supabase = await sukurtiSupabase();
  const { data } = await supabase
    .from("kelione")
    .select("pavadinimas")
    .eq("organizatorius_id", naudotojoId)
    .eq("busena", "planuojama");
  return (data ?? []).map((k) => k.pavadinimas as string).sort((a, b) => a.localeCompare(b, "lt"));
}

/** Duomenys viršutinei juostai. */
export function juostosNaudotojas(n: PrisijungesNaudotojas) {
  return { vardas: n.vardas, administratorius: n.sistemosRole === "administratorius" };
}
