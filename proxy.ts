// Proxy (Next.js 16; anksčiau – middleware) vykdomas prieš kiekvieną puslapio užklausą:
// 1) atnaujina Supabase sesiją (prisijungimo slapukus), kad ji nepasibaigtų;
// 2) neprisijungusį naudotoją iš uždarų puslapių nukreipia į prisijungimą.
// Tai tik pirmas patikrinimas – teises dar tikrina puslapiai, serverio veiksmai ir RLS.
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/** Puslapiai, kuriuos mato tik prisijungę naudotojai. */
const UZDARI = ["/keliones", "/paskyra", "/admin"];

export async function proxy(request: NextRequest) {
  let atsakymas = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(nauji, antrastes) {
          nauji.forEach(({ name, value }) => request.cookies.set(name, value));
          atsakymas = NextResponse.next({ request });
          nauji.forEach(({ name, value, options }) => atsakymas.cookies.set(name, value, options));
          // Atsakymų su sesijos slapukais negalima talpinti tarpinėje atmintyje (CDN)
          Object.entries(antrastes).forEach(([raktas, reiksme]) => atsakymas.headers.set(raktas, reiksme));
        },
      },
    },
  );

  // getClaims() patikrina prisijungimo žetoną ir, jei reikia, jį atnaujina
  const { data } = await supabase.auth.getClaims();
  const prisijunges = Boolean(data?.claims?.sub);
  const kelias = request.nextUrl.pathname;

  if (!prisijunges && UZDARI.some((p) => kelias === p || kelias.startsWith(`${p}/`))) {
    const adresas = request.nextUrl.clone();
    adresas.pathname = "/prisijungti";
    adresas.search = "";
    adresas.searchParams.set("grizti", kelias + request.nextUrl.search);
    return NextResponse.redirect(adresas);
  }

  if (prisijunges && kelias === "/prisijungti") {
    const adresas = request.nextUrl.clone();
    adresas.pathname = "/keliones";
    adresas.search = "";
    return NextResponse.redirect(adresas);
  }

  return atsakymas;
}

export const config = {
  // Ne statiniams failams, paveikslėliams ir auth maršrutams (jie patys tvarko slapukus)
  matcher: ["/((?!_next/static|_next/image|favicon.ico|auth/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
