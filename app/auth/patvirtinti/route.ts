// Slaptažodžio atkūrimo nuoroda iš laiško (P1):
//   /auth/patvirtinti?token_hash=…&type=recovery&next=/prisijungti/naujas-slaptazodis
// Patikrinamas vienkartinis kodas (galioja 1 val. – otp_expiry = 3600), sukuriama
// sesija ir naudotojas nukreipiamas nustatyti naujo slaptažodžio.
import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { sukurtiSupabase } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const parametrai = request.nextUrl.searchParams;
  const tokenHash = parametrai.get("token_hash");
  const tipas = parametrai.get("type") as EmailOtpType | null;
  const toliau = parametrai.get("next") ?? "/keliones";
  // Tik savo svetainės kelias (apsauga nuo nukreipimo į kitą svetainę)
  const saugusToliau = toliau.startsWith("/") && !toliau.startsWith("//") ? toliau : "/keliones";

  if (tokenHash && tipas) {
    const supabase = await sukurtiSupabase();
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: tipas });
    if (!error) return NextResponse.redirect(new URL(saugusToliau, request.url));
  }

  return NextResponse.redirect(new URL("/prisijungti/atkurti?klaida=nuoroda", request.url));
}
