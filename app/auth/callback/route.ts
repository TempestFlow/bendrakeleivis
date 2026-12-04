// „Google“ prisijungimo grįžimo adresas. Supabase grąžina vienkartinį kodą, kurį
// iškeičiame į sesiją. Pirmą kartą prisijungus paskyrą („naudotojas“) sukuria DB trigeris
// su „Google“ vardu ir el. paštu (TA5).
import { NextResponse, type NextRequest } from "next/server";
import { sukurtiSupabase } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const parametrai = request.nextUrl.searchParams;
  const kodas = parametrai.get("code");
  const atgal = (kelias: string) => NextResponse.redirect(new URL(kelias, request.url));

  if (!kodas) return atgal("/prisijungti");

  const supabase = await sukurtiSupabase();
  const { data, error } = await supabase.auth.exchangeCodeForSession(kodas);
  if (error || !data.user) {
    // pvz., užblokuota paskyra (Auth draudimas) arba pasenęs kodas
    return atgal(error?.code === "user_banned" ? "/prisijungti?klaida=uzblokuota" : "/prisijungti");
  }

  const { data: paskyra } = await supabase
    .from("naudotojas")
    .select("busena, sistemos_role")
    .eq("id", data.user.id)
    .maybeSingle();
  if (!paskyra || paskyra.busena !== "aktyvi") {
    await supabase.auth.signOut({ scope: "local" });
    return atgal("/prisijungti?klaida=uzblokuota");
  }

  await supabase.rpc("pazymeti_prisijungima");

  const kvietimas = parametrai.get("kvietimas");
  if (kvietimas) {
    const { data: kelioneId, error: e } = await supabase.rpc("prisijungti_pagal_kvietima", { p_kodas: kvietimas });
    return atgal(e ? "/keliones?pranesimas=kvietimasNebegalioja" : `/keliones/${kelioneId}?pranesimas=prisijungtaPrieKeliones`);
  }
  if (paskyra.sistemos_role === "administratorius") return atgal("/admin/paskyros");

  const grizti = parametrai.get("grizti");
  return atgal(grizti && grizti.startsWith("/") && !grizti.startsWith("//") ? grizti : "/keliones");
}
