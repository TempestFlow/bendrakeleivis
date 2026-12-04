// Bendros API testų pagalbinės funkcijos.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { atkurtiDemonstracinius, sukurtiAdminKlienta } from "@/scripts/demo/atkurti";
import { DEMO_SLAPTAZODIS, PASKYROS, type PaskyrosRaktas } from "@/scripts/demo/duomenys";

export { KELIONES, PASKYROS } from "@/scripts/demo/duomenys";

/** Klientas su slaptu raktu – apeina RLS (tik testų paruošimui ir patikrinimui). */
export const admin = sukurtiAdminKlienta();

/** Neprisijungusio lankytojo klientas (viešas raktas). */
export function anonimas(): SupabaseClient {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}

const prisijungusieji = new Map<string, SupabaseClient>();

/** Klientas, prisijungęs demonstracine paskyra (veikia RLS kaip naršyklėje). */
export async function kaip(raktas: PaskyrosRaktas): Promise<SupabaseClient> {
  const jau = prisijungusieji.get(raktas);
  if (jau) return jau;
  const klientas = anonimas();
  const { error } = await klientas.auth.signInWithPassword({
    email: PASKYROS[raktas].elPastas!,
    password: DEMO_SLAPTAZODIS,
  });
  if (error) throw new Error(`Nepavyko prisijungti (${raktas}): ${error.message}`);
  prisijungusieji.set(raktas, klientas);
  return klientas;
}

/** Atkuria demonstracinius duomenis (kiekvieno testų failo pradžioje). */
export async function atkurti(): Promise<void> {
  // Po seed paskyros sukuriamos iš naujo, todėl senos sesijos nebegalioja.
  prisijungusieji.clear();
  await atkurtiDemonstracinius(admin);
}

/**
 * Nauja kelionė testui: organizatorius ją sukuria per sukurti_kelione(),
 * sukuria kvietimą, o kiti nariai prisijungia per prisijungti_pagal_kvietima().
 */
export async function naujaKelione(
  organizatorius: PaskyrosRaktas,
  dalyviai: PaskyrosRaktas[],
  laukai: { kryptis?: string; pradzios_data?: string; pabaigos_data?: string } = {},
): Promise<string> {
  const org = await kaip(organizatorius);
  const { data: kelioneId, error } = await org.rpc("sukurti_kelione", {
    p_pavadinimas: `Testo kelionė ${Date.now()}`,
    p_kryptis: laukai.kryptis ?? null,
    p_pradzios_data: laukai.pradzios_data ?? null,
    p_pabaigos_data: laukai.pabaigos_data ?? null,
  });
  if (error) throw new Error(`sukurti_kelione: ${error.message}`);

  const kodas = Array.from({ length: 16 }, () => "abcXYZ0123456789"[Math.floor(Math.random() * 16)]).join("");
  const kv = await org.from("kvietimas").insert({ kelione_id: kelioneId, kodas });
  if (kv.error) throw new Error(`kvietimas: ${kv.error.message}`);

  for (const d of dalyviai) {
    const { error: e } = await (await kaip(d)).rpc("prisijungti_pagal_kvietima", { p_kodas: kodas });
    if (e) throw new Error(`prisijungti_pagal_kvietima (${d}): ${e.message}`);
  }
  return kelioneId as string;
}

/** Pasiūlymas, kurį pateikia narys (tiesioginis įrašas su RLS). */
export async function pasiulyti(
  autorius: PaskyrosRaktas,
  kelioneId: string,
  laukai: { tipas: "vieta" | "kryptis" | "datos"; reiksme: string; diena?: number },
): Promise<string> {
  const { data, error } = await (await kaip(autorius))
    .from("pasiulymas")
    .insert({ kelione_id: kelioneId, ...laukai })
    .select("id")
    .single();
  if (error) throw new Error(`pasiūlymas: ${error.message}`);
  return data.id as string;
}

export async function balsuoti(kas: PaskyrosRaktas, pasiulymasId: string, reiksme: "uz" | "pries") {
  return (await kaip(kas)).rpc("balsuoti", { p_pasiulymas_id: pasiulymasId, p_reiksme: reiksme });
}

export async function balansai(kelioneId: string): Promise<Record<string, number>> {
  const { data, error } = await admin
    .from("nariu_balansai")
    .select("naudotojas_id, balansas")
    .eq("kelione_id", kelioneId);
  if (error) throw new Error(error.message);
  return Object.fromEntries((data ?? []).map((e) => [e.naudotojas_id, Number(e.balansas)]));
}
