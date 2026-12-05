"use server";

// Paskyrų serverio veiksmai: prisijungimas, registracija, „Google“, slaptažodžio
// atkūrimas ir keitimas, vardo keitimas, paskyros ištrynimas (R1.1, R1.2, P1, P2).
// Kiekvienas veiksmas pats patikrina duomenis (zod) – naršyklės patikra tik patogumui.
import { createClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { supabaseAdresas, supabaseViesasRaktas, svetainesAdresas } from "@/lib/aplinka";
import { t } from "@/lib/i18n";
import { authKlaida } from "@/lib/klaidos";
import { prisijungtiPagalKvietima } from "@/lib/kvietimai";
import { gautiPrisijungusi, organizuojamosKeliones } from "@/lib/naudotojas";
import { saugusKelias } from "@/lib/nukreipimas";
import {
  atkurimoSchema,
  laukuKlaidos,
  naujoSlaptazodzioSchema,
  prisijungimoSchema,
  registracijosSchema,
  vardoSchema,
  type LaukuKlaidos,
} from "@/lib/schemos/paskyra";
import { balsuojamiPasiulymai, naudotojoKeliones, pranestiApieRezultatus } from "@/lib/pranesimai";
import { sukurtiAdminSupabase } from "@/lib/supabase/admin";
import { sukurtiSupabase } from "@/lib/supabase/server";
import { ISVALYTA, likoMinuciu, poNesekmingoBandymo, reikiaIsvalyti, uzraktoTrukme, type UzraktoBusena } from "@/lib/uzraktas";

/** Formos būsena po serverio veiksmo: klaidos prie laukų, bendra klaida arba sėkmės pranešimas. */
export type FormosBusena = {
  klaidos?: LaukuKlaidos;
  bendraKlaida?: string;
  pranesimas?: string;
  /** Veiksmas atliktas, bet el. laiškų išsiųsti nepavyko (N7.4). */
  ispejimas?: string;
};

function tekstas(formData: FormData, laukas: string): string {
  const reiksme = formData.get(laukas);
  return typeof reiksme === "string" ? reiksme : "";
}

/**
 * Po sėkmingo prisijungimo ar registracijos: įrašomas prisijungimo laikas, prisijungiama
 * prie kelionės pagal kvietimą (jei jis buvo) ir atidaromas tinkamas langas.
 * Administratorius kelionėse nedalyvauja, todėl jo kvietimas neprijungia (tai tikrina ir DB).
 * redirect() meta specialią išimtį, todėl šios funkcijos negalima kviesti try bloke.
 */
async function baigtiPrisijungima(formData: FormData, administratorius: boolean): Promise<never> {
  const supabase = await sukurtiSupabase();
  const { error: laikoKlaida } = await supabase.rpc("pazymeti_prisijungima");
  if (laikoKlaida) console.error("Prisijungimo laiko įrašyti nepavyko:", laikoKlaida.message);

  const kvietimas = tekstas(formData, "kvietimas");
  if (administratorius) {
    redirect(kvietimas ? "/admin/paskyros?pranesimas=administratoriusNeprisijungia" : "/admin/paskyros");
  }
  if (kvietimas) redirect(await prisijungtiPagalKvietima(kvietimas));
  redirect(saugusKelias(tekstas(formData, "grizti")) ?? "/keliones");
}

// ---------------------------------------------------------------------
// Prisijungimas el. paštu (su 5 bandymų užraktu, N12.5)
// ---------------------------------------------------------------------

export async function prisijungti(_ankstesne: FormosBusena, formData: FormData): Promise<FormosBusena> {
  const tikrinimas = prisijungimoSchema.safeParse({
    elPastas: tekstas(formData, "elPastas"),
    slaptazodis: tekstas(formData, "slaptazodis"),
  });
  if (!tikrinimas.success) return { klaidos: laukuKlaidos(tikrinimas.error) };
  const { elPastas, slaptazodis } = tikrinimas.data;

  // Užrakto būsena saugoma Auth paskyros app_metadata – ją skaito ir keičia tik serveris.
  const admin = sukurtiAdminSupabase();
  const { data: paskyra } = await admin
    .from("naudotojas")
    .select("id, busena, sistemos_role")
    .eq("el_pastas", elPastas)
    .maybeSingle();

  let uzraktas: UzraktoBusena = {};
  if (paskyra) {
    const { data } = await admin.auth.admin.getUserById(paskyra.id);
    uzraktas = (data.user?.app_metadata ?? {}) as UzraktoBusena;
    const liko = likoMinuciu(uzraktas, new Date());
    if (liko !== null) return { bendraKlaida: t("prisijungimas.uzrakinta", { n: liko }) };
  }

  const supabase = await sukurtiSupabase();
  const { error } = await supabase.auth.signInWithPassword({ email: elPastas, password: slaptazodis });

  if (error) {
    if (error.code === "user_banned") return { bendraKlaida: t("prisijungimas.uzblokuota") };
    if (error.code === "invalid_credentials" && paskyra) {
      const { busena, uzrakinta } = poNesekmingoBandymo(uzraktas, new Date(), uzraktoTrukme());
      await admin.auth.admin.updateUserById(paskyra.id, { app_metadata: busena });
      if (uzrakinta) return { bendraKlaida: t("prisijungimas.uzrakinta", { n: Math.ceil(uzraktoTrukme()) }) };
    }
    return { bendraKlaida: authKlaida(error.code, "prisijungimas.nepavyko") };
  }

  // Paskyra užblokuota arba ištrinta duomenų bazėje (net jei Auth tarnyba dar įleido)
  if (paskyra && paskyra.busena !== "aktyvi") {
    await supabase.auth.signOut({ scope: "local" });
    return { bendraKlaida: t("prisijungimas.uzblokuota") };
  }

  if (paskyra && reikiaIsvalyti(uzraktas)) {
    await admin.auth.admin.updateUserById(paskyra.id, { app_metadata: ISVALYTA });
  }

  return baigtiPrisijungima(formData, paskyra?.sistemos_role === "administratorius");
}

// ---------------------------------------------------------------------
// Registracija (R1.1, N13.1)
// ---------------------------------------------------------------------

export async function registruotis(_ankstesne: FormosBusena, formData: FormData): Promise<FormosBusena> {
  const tikrinimas = registracijosSchema.safeParse({
    vardas: tekstas(formData, "vardas"),
    elPastas: tekstas(formData, "elPastas"),
    slaptazodis: tekstas(formData, "slaptazodis"),
    sutinku: formData.get("sutinku") === "on",
  });
  if (!tikrinimas.success) return { klaidos: laukuKlaidos(tikrinimas.error) };
  const { vardas, elPastas, slaptazodis } = tikrinimas.data;

  const supabase = await sukurtiSupabase();
  // Įrašą „naudotojas“ sukuria duomenų bazės trigeris sukurti_naudotoja() iš options.data.vardas
  const { data, error } = await supabase.auth.signUp({
    email: elPastas,
    password: slaptazodis,
    options: { data: { vardas } },
  });

  if (error) {
    if (error.code === "user_already_exists" || error.code === "email_exists") {
      return { klaidos: { elPastas: t("registracija.elPastasUzimtas") } };
    }
    if (error.code === "weak_password") return { klaidos: { slaptazodis: authKlaida(error.code) } };
    console.error("Registracija nepavyko:", error.code, error.message);
    return { bendraKlaida: authKlaida(error.code, "registracija.nepavyko") };
  }
  // Jei el. pašto patvirtinimas būtų įjungtas, sesijos dar nebūtų (žr. README)
  if (!data.session) return { klaidos: { elPastas: t("registracija.elPastasUzimtas") } };

  return baigtiPrisijungima(formData, false);
}

// ---------------------------------------------------------------------
// Prisijungimas su „Google“ (OAuth)
// ---------------------------------------------------------------------

async function svetainesKilme(): Promise<string> {
  return (await headers()).get("origin") ?? svetainesAdresas();
}

export async function prisijungtiSuGoogle(_ankstesne: FormosBusena, formData: FormData): Promise<FormosBusena> {
  // Ar „Google“ įjungtas Supabase nustatymuose? Jei ne – aiškus pranešimas, o ne klaidos puslapis (N7.4).
  try {
    const atsakymas = await fetch(`${supabaseAdresas()}/auth/v1/settings`, {
      headers: { apikey: supabaseViesasRaktas() },
      cache: "no-store",
    });
    const nustatymai = (await atsakymas.json()) as { external?: { google?: boolean } };
    if (!nustatymai.external?.google) return { bendraKlaida: t("prisijungimas.googleNeveikia") };
  } catch {
    return { bendraKlaida: t("prisijungimas.googleNeveikia") };
  }

  const atgal = new URL("/auth/callback", await svetainesKilme());
  const kvietimas = tekstas(formData, "kvietimas");
  const grizti = saugusKelias(tekstas(formData, "grizti"));
  if (kvietimas) atgal.searchParams.set("kvietimas", kvietimas);
  if (grizti) atgal.searchParams.set("grizti", grizti);

  const supabase = await sukurtiSupabase();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: atgal.toString() },
  });
  if (error || !data.url) return { bendraKlaida: t("prisijungimas.googleNeveikia") };
  redirect(data.url);
}

// ---------------------------------------------------------------------
// Slaptažodžio atkūrimas (P1)
// ---------------------------------------------------------------------

export async function atkurtiSlaptazodi(_ankstesne: FormosBusena, formData: FormData): Promise<FormosBusena> {
  const tikrinimas = atkurimoSchema.safeParse({ elPastas: tekstas(formData, "elPastas") });
  if (!tikrinimas.success) return { klaidos: laukuKlaidos(tikrinimas.error) };

  // Laišką siunčia Supabase Auth pagal lietuvišką šabloną supabase/templates/atkurimas.html.
  // Atsakymas visada tas pats – neatskleidžiame, ar tokia paskyra yra.
  const supabase = await sukurtiSupabase();
  const { error } = await supabase.auth.resetPasswordForEmail(tikrinimas.data.elPastas);
  if (error) {
    console.error("Atkūrimo laiškas neišsiųstas:", error.code, error.message);
    if (error.code?.startsWith("over_")) return { bendraKlaida: authKlaida(error.code) };
    return { bendraKlaida: t("atkurimas.nepavykoIssiusti") };
  }
  return { pranesimas: t("atkurimas.issiusta") };
}

/** Naujas slaptažodis po atkūrimo nuorodos (sesija jau sukurta maršrute /auth/patvirtinti). */
export async function nustatytiNaujaSlaptazodi(_ankstesne: FormosBusena, formData: FormData): Promise<FormosBusena> {
  const tikrinimas = naujoSlaptazodzioSchema.safeParse({
    slaptazodis: tekstas(formData, "slaptazodis"),
    pakartotas: tekstas(formData, "pakartotas"),
  });
  if (!tikrinimas.success) return { klaidos: laukuKlaidos(tikrinimas.error) };

  const supabase = await sukurtiSupabase();
  const { data, error } = await supabase.auth.updateUser({ password: tikrinimas.data.slaptazodis });
  if (error) {
    if (error.code === "same_password" || error.code === "weak_password") {
      return { klaidos: { slaptazodis: authKlaida(error.code) } };
    }
    if (error.code === "session_not_found" || error.status === 401) {
      return { bendraKlaida: t("atkurimas.nuorodaNegalioja") };
    }
    return { bendraKlaida: authKlaida(error.code) };
  }

  // Atkūrus slaptažodį užraktas nebetaikomas – naudotojas įrodė, kad valdo el. paštą
  if (data.user) await sukurtiAdminSupabase().auth.admin.updateUserById(data.user.id, { app_metadata: ISVALYTA });
  await supabase.rpc("pazymeti_prisijungima");
  redirect("/keliones?pranesimas=slaptazodisPakeistas");
}

// ---------------------------------------------------------------------
// Paskyros puslapis (P2)
// ---------------------------------------------------------------------

export async function keistiVarda(_ankstesne: FormosBusena, formData: FormData): Promise<FormosBusena> {
  const naudotojas = await gautiPrisijungusi();
  if (!naudotojas || naudotojas.busena !== "aktyvi") return { bendraKlaida: t("bendra.nepavykoIssaugoti") };

  const tikrinimas = vardoSchema.safeParse({ vardas: tekstas(formData, "vardas") });
  if (!tikrinimas.success) return { klaidos: laukuKlaidos(tikrinimas.error) };

  // RLS leidžia keisti tik savo eilutę ir tik stulpelį „vardas“
  const supabase = await sukurtiSupabase();
  const { error } = await supabase.from("naudotojas").update({ vardas: tikrinimas.data.vardas }).eq("id", naudotojas.id);
  if (error) return { bendraKlaida: t("bendra.nepavykoIssaugoti") };

  revalidatePath("/", "layout");
  return { pranesimas: t("paskyra.vardasPakeistas") };
}

export async function keistiSlaptazodi(_ankstesne: FormosBusena, formData: FormData): Promise<FormosBusena> {
  const naudotojas = await gautiPrisijungusi();
  if (!naudotojas || naudotojas.busena !== "aktyvi") return { bendraKlaida: t("bendra.nepavykoIssaugoti") };

  const tikrinimas = naujoSlaptazodzioSchema.safeParse({
    slaptazodis: tekstas(formData, "slaptazodis"),
    pakartotas: tekstas(formData, "pakartotas"),
  });
  if (!tikrinimas.success) return { klaidos: laukuKlaidos(tikrinimas.error) };

  // Jei paskyra turi slaptažodį – pirmiausia patikriname dabartinį (atskiru klientu,
  // kad nepasikeistų naršyklės sesija). „Google“ paskyra slaptažodį nusistato be jo.
  // Galioja tas pats 5 bandymų užraktas kaip prisijungiant (N12.5) – kitaip dabartinį
  // slaptažodį būtų galima spėlioti be ribos.
  if (naudotojas.turiSlaptazodi && naudotojas.elPastas) {
    const dabartinis = tekstas(formData, "dabartinis");
    if (!dabartinis) return { klaidos: { dabartinis: t("prisijungimas.iveskiteSlaptazodi") } };

    const admin = sukurtiAdminSupabase();
    const { data: auth } = await admin.auth.admin.getUserById(naudotojas.id);
    const uzraktas = (auth.user?.app_metadata ?? {}) as UzraktoBusena;
    const liko = likoMinuciu(uzraktas, new Date());
    if (liko !== null) return { klaidos: { dabartinis: t("prisijungimas.uzrakinta", { n: liko }) } };

    const tikrintojas = createClient(supabaseAdresas(), supabaseViesasRaktas(), {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error } = await tikrintojas.auth.signInWithPassword({ email: naudotojas.elPastas, password: dabartinis });
    if (error) {
      const { busena, uzrakinta } = poNesekmingoBandymo(uzraktas, new Date(), uzraktoTrukme());
      await admin.auth.admin.updateUserById(naudotojas.id, { app_metadata: busena });
      if (uzrakinta) return { klaidos: { dabartinis: t("prisijungimas.uzrakinta", { n: Math.ceil(uzraktoTrukme()) }) } };
      return { klaidos: { dabartinis: t("paskyra.dabartinisNeteisingas") } };
    }
    await tikrintojas.auth.signOut({ scope: "local" });
    if (reikiaIsvalyti(uzraktas)) await admin.auth.admin.updateUserById(naudotojas.id, { app_metadata: ISVALYTA });
  }

  const supabase = await sukurtiSupabase();
  const { error } = await supabase.auth.updateUser({ password: tikrinimas.data.slaptazodis });
  if (error) {
    if (error.code === "same_password" || error.code === "weak_password") {
      return { klaidos: { slaptazodis: authKlaida(error.code) } };
    }
    return { bendraKlaida: authKlaida(error.code) };
  }
  return { pranesimas: t("paskyra.slaptazodisPakeistas") };
}

/**
 * Paskyros ištrynimas (P2, verslo taisyklė 5). Naudotojo įrašas lieka („Buvęs narys“),
 * kad liktų jo išlaidos, balsai ir žinutės; el. paštas ir auth paskyra (su slaptažodžio
 * maiša) pašalinami. Kol naudotojas organizuoja neužbaigtą kelionę – ištrinti negalima.
 */
export async function istrintiPaskyra(): Promise<FormosBusena> {
  const naudotojas = await gautiPrisijungusi();
  if (!naudotojas || naudotojas.busena !== "aktyvi") return { bendraKlaida: t("paskyra.nepavykoIstrinti") };

  const keliones = await organizuojamosKeliones(naudotojas.id);
  if (keliones.length > 0) {
    return { bendraKlaida: t("paskyra.organizuojate", { pavadinimai: keliones.map((k) => `„${k}“`).join(", ") }) };
  }

  // Ištrinto nario balsų nebelaukiama – jo kelionėse balsavimai gali baigtis (taisyklė 12)
  const balsuojami = await balsuojamiPasiulymai(await naudotojoKeliones(naudotojas.id));
  const admin = sukurtiAdminSupabase();
  const { error } = await admin
    .from("naudotojas")
    .update({ busena: "istrinta", vardas: "Buvęs narys", el_pastas: null })
    .eq("id", naudotojas.id);
  if (error) {
    console.error("Paskyros ištrynimas nepavyko:", error.message);
    return { bendraKlaida: t("paskyra.nepavykoIstrinti") };
  }

  // Pirma atsijungiame (kol paskyra dar yra), tada pašaliname auth paskyrą
  const supabase = await sukurtiSupabase();
  await supabase.auth.signOut({ scope: "local" });
  const trynimas = await admin.auth.admin.deleteUser(naudotojas.id);
  if (trynimas.error) console.error("Auth paskyros pašalinti nepavyko:", trynimas.error.message);
  await pranestiApieRezultatus(balsuojami);

  redirect("/prisijungti?pranesimas=paskyraIstrinta");
}
