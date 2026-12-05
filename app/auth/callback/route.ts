// „Google“ prisijungimo grįžimo adresas. Supabase grąžina vienkartinį kodą, kurį
// iškeičiame į sesiją. Pirmą kartą prisijungus paskyrą („naudotojas“) sukuria DB trigeris
// su „Google“ vardu ir el. paštu (TA5).
import { NextResponse, type NextRequest } from "next/server";
import { prisijungtiPagalKvietima } from "@/lib/kvietimai";
import { saugusKelias } from "@/lib/nukreipimas";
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

  const { error: laikoKlaida } = await supabase.rpc("pazymeti_prisijungima");
  if (laikoKlaida) console.error("Prisijungimo laiko įrašyti nepavyko:", laikoKlaida.message);

  // Administratorius kelionėse nedalyvauja – jo kvietimas neprijungia (tai tikrina ir DB)
  const kvietimas = parametrai.get("kvietimas");
  if (paskyra.sistemos_role === "administratorius") {
    return atgal(kvietimas ? "/admin/paskyros?pranesimas=administratoriusNeprisijungia" : "/admin/paskyros");
  }
  if (kvietimas) return atgal(await prisijungtiPagalKvietima(kvietimas));

  return atgal(saugusKelias(parametrai.get("grizti")) ?? "/keliones");
}
