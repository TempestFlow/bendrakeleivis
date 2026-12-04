// Atjungia naudotoją ir grąžina į prisijungimo langą. Naudojama, kai užblokuoto
// naudotojo sesija dar galioja: serverio komponentas slapukų ištrinti negali, o maršrutas – gali.
import { NextResponse, type NextRequest } from "next/server";
import { sukurtiSupabase } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const supabase = await sukurtiSupabase();
  await supabase.auth.signOut({ scope: "local" });

  const adresas = new URL("/prisijungti", request.url);
  if (request.nextUrl.searchParams.get("klaida") === "uzblokuota") {
    adresas.searchParams.set("klaida", "uzblokuota");
  }
  return NextResponse.redirect(adresas);
}
