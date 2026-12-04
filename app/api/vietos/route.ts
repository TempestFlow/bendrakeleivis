// GET /api/vietos?q=… – vietų paieška per Nominatim (R4.2, N7.1, taisyklė 21).
// Naršyklė į Nominatim nesikreipia – užklausą siunčia mūsų serveris, todėl:
//   – užklausoje visada yra sistemos pavadinimas (User-Agent antraštė);
//   – laikomasi ribos ≤ 1 užklausa per sekundę;
//   – tie patys atsakymai saugomi atmintyje (Nominatim taisyklės prašo nekartoti užklausų).
// Paieška vykdoma tik paspaudus „Ieškoti“ (automatinio užbaigimo nėra).
import { NextResponse, type NextRequest } from "next/server";
import { nominatimUserAgent } from "@/lib/aplinka";
import { t } from "@/lib/i18n";
import { gautiPrisijungusi } from "@/lib/naudotojas";
import { nominatimVietos, paieskosTekstas, type RastaVieta } from "@/lib/vietos";

const NOMINATIM = "https://nominatim.openstreetmap.org/search";
const TARPAS_MS = 1000;
const PODELIO_DYDIS = 100;

// Ši būsena galioja vienam serverio procesui (README: „Vietų paieška“).
let kitasLeidziamas = 0;
const podelis = new Map<string, RastaVieta[]>();

/** Laukia savo eilės: kiekviena užklausa gauna laiką bent 1 s po ankstesnės. */
async function lauktiEiles() {
  const dabar = Date.now();
  const mano = Math.max(dabar, kitasLeidziamas);
  kitasLeidziamas = mano + TARPAS_MS;
  if (mano > dabar) await new Promise((r) => setTimeout(r, mano - dabar));
}

export async function GET(request: NextRequest) {
  // Tik prisijungusiems – kitaip tai būtų atviras tarpininkas į Nominatim
  const naudotojas = await gautiPrisijungusi();
  if (!naudotojas || naudotojas.busena !== "aktyvi") {
    return NextResponse.json({ klaida: t("dbKlaidos.neprisijunges") }, { status: 401 });
  }

  const q = paieskosTekstas(request.nextUrl.searchParams.get("q"));
  if (!q) return NextResponse.json({ klaida: t("pasiulymai.paieskaPerTrumpa") }, { status: 400 });

  const raktas = q.toLocaleLowerCase("lt");
  const issaugota = podelis.get(raktas);
  if (issaugota) return NextResponse.json({ vietos: issaugota });

  try {
    await lauktiEiles();
    const adresas = `${NOMINATIM}?${new URLSearchParams({ format: "jsonv2", limit: "5", "accept-language": "lt", q })}`;
    const atsakymas = await fetch(adresas, {
      headers: { "User-Agent": nominatimUserAgent(), Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (!atsakymas.ok) throw new Error(`Nominatim atsakė ${atsakymas.status}`);
    const vietos = nominatimVietos(await atsakymas.json());

    if (podelis.size >= PODELIO_DYDIS) podelis.delete(podelis.keys().next().value!);
    podelis.set(raktas, vietos);
    return NextResponse.json({ vietos });
  } catch (klaida) {
    // N7.4: paslauga nepasiekiama – pranešame naudotojui, klaidą įrašome į žurnalą
    console.error("Vietų paieška nepavyko:", klaida instanceof Error ? klaida.message : klaida);
    return NextResponse.json({ klaida: t("pasiulymai.paieskaNeveikia") }, { status: 503 });
  }
}
