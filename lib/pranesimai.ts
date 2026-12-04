// El. pašto pranešimai (P3, verslo taisyklė 18): nauji pasiūlymai, balsavimo rezultatai ir
// atsiskaitymai. Žinutėms laiškai nesiunčiami – apie jas pranešama tik sistemoje.
//
// Narių el. pašto adresų kiti nariai per RLS nemato, todėl gavėjai imami per serverio
// (admin) klientą – tik aktyvūs kelionės nariai su aktyvia paskyra.
//
// Laiško nepavykus išsiųsti (taisyklė 22, N7.4) pats veiksmas lieka atliktas: siustiLaiska
// bando iki 3 kartų ir klaidą įrašo į žurnalą, o čia grąžinama false – veiksmas tada parodo
// naudotojui įspėjimą (`laiskuIspejimas`).
import "server-only";
import { svetainesAdresas } from "@/lib/aplinka";
import { pasiulymoReiksme } from "@/lib/balsavimas";
import { suma } from "@/lib/formatai";
import { t } from "@/lib/i18n";
import { atsiskaitymoLaiskas, pasiulymoAprasymas, pasiulymoLaiskas, rezultatuLaiskas, type LaiskoTurinys } from "@/lib/laiskai";
import { siustiLaiska } from "@/lib/pastas";
import { sukurtiAdminSupabase } from "@/lib/supabase/admin";

type Gavejas = { id: string; vardas: string; elPastas: string };
type Tipas = "vieta" | "kryptis" | "datos";

/** Įspėjimo tekstas veiksmo rezultatui, jei bent vieno laiško išsiųsti nepavyko. */
export function laiskuIspejimas(pavyko: boolean): string | undefined {
  return pavyko ? undefined : t("pranesimai.laiskuNepavyko");
}

/** Pranešimo klaida (pvz., nepasiekiama DB) neturi sugadinti jau atlikto veiksmo. */
async function saugiai(pavadinimas: string, veiksmas: () => Promise<boolean>): Promise<boolean> {
  try {
    return await veiksmas();
  } catch (klaida) {
    console.error(`Pranešimo „${pavadinimas}“ išsiųsti nepavyko:`, klaida instanceof Error ? klaida.message : klaida);
    return false;
  }
}

/** Kelionės pavadinimas ir aktyvūs nariai su el. paštu. */
async function kelionesGavejai(kelionesId: string): Promise<{ pavadinimas: string; gavejai: Gavejas[] }> {
  const admin = sukurtiAdminSupabase();
  const [kelione, nariai] = await Promise.all([
    admin.from("kelione").select("pavadinimas").eq("id", kelionesId).single(),
    admin.from("naryste").select("naudotojas_id, naudotojas(vardas, el_pastas, busena)").eq("kelione_id", kelionesId).eq("busena", "aktyvi"),
  ]);
  if (kelione.error) throw new Error(kelione.error.message);
  if (nariai.error) throw new Error(nariai.error.message);

  type Eilute = { naudotojas_id: string; naudotojas: { vardas: string; el_pastas: string | null; busena: string } | null };
  const gavejai = (nariai.data as unknown as Eilute[])
    .filter((n) => n.naudotojas?.busena === "aktyvi" && n.naudotojas.el_pastas)
    .map((n) => ({ id: n.naudotojas_id, vardas: n.naudotojas!.vardas, elPastas: n.naudotojas!.el_pastas! }));
  return { pavadinimas: kelione.data.pavadinimas, gavejai };
}

/** Laiškai siunčiami lygiagrečiai; true – jei pavyko visi. */
async function siustiVisiems(gavejai: Gavejas[], laiskas: LaiskoTurinys): Promise<boolean> {
  const rezultatai = await Promise.all(gavejai.map((g) => siustiLaiska(g.elPastas, laiskas)));
  return rezultatai.every(Boolean);
}

const nuoroda = (kelionesId: string, langas: "pasiulymai" | "islaidos" | "" = "") =>
  `${svetainesAdresas()}/keliones/${kelionesId}${langas ? `/${langas}` : ""}`;

// ---------------------------------------------------------------------
// Naujas pasiūlymas
// ---------------------------------------------------------------------

/** Naujas pasiūlymas – visiems kitiems aktyviems nariams (autoriui laiško nereikia). */
export function pranestiApiePasiulyma(
  kelionesId: string,
  autoriusId: string,
  p: { tipas: Tipas; reiksme: string; diena: number | null; komentaras: string | null },
): Promise<boolean> {
  return saugiai("naujas pasiūlymas", async () => {
    const { pavadinimas, gavejai } = await kelionesGavejai(kelionesId);
    const autorius = gavejai.find((g) => g.id === autoriusId)?.vardas ?? "";
    const laiskas = pasiulymoLaiskas({
      kelione: pavadinimas,
      autorius,
      pasiulymas: pasiulymoAprasymas(p),
      komentaras: p.komentaras,
      nuoroda: nuoroda(kelionesId, "pasiulymai"),
    });
    return siustiVisiems(
      gavejai.filter((g) => g.id !== autoriusId),
      laiskas,
    );
  });
}

// ---------------------------------------------------------------------
// Balsavimo rezultatai
// ---------------------------------------------------------------------
//
// Rezultatą nustato DB (po balso, nario pašalinimo, pasiūlymo ištrynimo, paskyros blokavimo…),
// todėl veiksmas prieš save įsimena, kurie pasiūlymai buvo „balsuojama“, o po jo –
// praneša apie tuos, kurie tapo „priimtas“ arba „atmestas“.

/** Balsuojamų pasiūlymų id nurodytose kelionėse (prieš veiksmą). */
export async function balsuojamiPasiulymai(kelionesIds: string[]): Promise<string[]> {
  if (kelionesIds.length === 0) return [];
  try {
    const admin = sukurtiAdminSupabase();
    const { data, error } = await admin.from("pasiulymas").select("id").in("kelione_id", kelionesIds).eq("busena", "balsuojama");
    if (error) throw new Error(error.message);
    return data.map((p) => p.id);
  } catch (klaida) {
    console.error("Nepavyko gauti balsuojamų pasiūlymų:", klaida instanceof Error ? klaida.message : klaida);
    return [];
  }
}

/** Planuojamos kelionės, kuriose naudotojas yra aktyvus narys (paskyros blokavimui ir ištrynimui). */
export async function naudotojoKeliones(naudotojasId: string): Promise<string[]> {
  try {
    const admin = sukurtiAdminSupabase();
    const { data, error } = await admin
      .from("naryste")
      .select("kelione_id, kelione!inner(busena)")
      .eq("naudotojas_id", naudotojasId)
      .eq("busena", "aktyvi")
      .eq("kelione.busena", "planuojama");
    if (error) throw new Error(error.message);
    return data.map((n) => n.kelione_id);
  } catch (klaida) {
    console.error("Nepavyko gauti naudotojo kelionių:", klaida instanceof Error ? klaida.message : klaida);
    return [];
  }
}

/** Rezultato eilutė laiškui. Krypčiai ir datoms pranešama tik apie išrinktą variantą. */
function rezultatoEilute(p: { tipas: Tipas; reiksme: string; diena: number | null; busena: string; balsas: { reiksme: string }[] }): string | null {
  if (p.tipas === "vieta") {
    const k = {
      reiksme: p.reiksme,
      diena: p.diena ?? 1,
      uz: p.balsas.filter((b) => b.reiksme === "uz").length,
      pries: p.balsas.filter((b) => b.reiksme === "pries").length,
    };
    return t(p.busena === "priimtas" ? "laiskai.vietaPriimta" : "laiskai.vietaAtmesta", k);
  }
  if (p.busena !== "priimtas") return null;
  return p.tipas === "kryptis"
    ? t("laiskai.kryptisIsrinkta", { reiksme: p.reiksme })
    : t("laiskai.datosIsrinktos", { reiksme: pasiulymoReiksme("datos", p.reiksme) });
}

/** Laiškai apie pasiūlymus, kurie buvo balsuojami, o dabar jau priimti arba atmesti. */
export function pranestiApieRezultatus(buvoBalsuojami: string[]): Promise<boolean> {
  if (buvoBalsuojami.length === 0) return Promise.resolve(true);
  return saugiai("balsavimo rezultatai", async () => {
    const admin = sukurtiAdminSupabase();
    const { data, error } = await admin
      .from("pasiulymas")
      .select("id, kelione_id, tipas, reiksme, diena, busena, sukurta, balsas(reiksme)")
      .in("id", buvoBalsuojami)
      .in("busena", ["priimtas", "atmestas"])
      .order("sukurta");
    if (error) throw new Error(error.message);

    // Vienas laiškas kiekvienam nariui kiekvienai kelionei
    const pagalKelione = new Map<string, string[]>();
    for (const p of data as { kelione_id: string; tipas: Tipas; reiksme: string; diena: number | null; busena: string; balsas: { reiksme: string }[] }[]) {
      const eilute = rezultatoEilute(p);
      if (eilute) pagalKelione.set(p.kelione_id, [...(pagalKelione.get(p.kelione_id) ?? []), eilute]);
    }

    const rezultatai = await Promise.all(
      [...pagalKelione].map(async ([kelionesId, eilutes]) => {
        const { pavadinimas, gavejai } = await kelionesGavejai(kelionesId);
        return siustiVisiems(gavejai, rezultatuLaiskas({ kelione: pavadinimas, eilutes, nuoroda: nuoroda(kelionesId) }));
      }),
    );
    return rezultatai.every(Boolean);
  });
}

// ---------------------------------------------------------------------
// Atsiskaitymai
// ---------------------------------------------------------------------

/** „pazymetas“ – laiškas gavėjui; „patvirtintas“ / „atmestas“ – mokėtojui. */
export function pranestiApieAtsiskaityma(atsiskaitymoId: string, ivykis: "pazymetas" | "patvirtintas" | "atmestas"): Promise<boolean> {
  return saugiai("atsiskaitymas", async () => {
    const admin = sukurtiAdminSupabase();
    const { data: a, error } = await admin
      .from("atsiskaitymas")
      .select("kelione_id, moketojas_id, gavejas_id, suma, kelione(pavadinimas)")
      .eq("id", atsiskaitymoId)
      .single();
    if (error) throw new Error(error.message);

    const { data: zmones, error: klaida } = await admin
      .from("naudotojas")
      .select("id, vardas, el_pastas, busena")
      .in("id", [a.moketojas_id, a.gavejas_id]);
    if (klaida) throw new Error(klaida.message);
    const moketojas = zmones.find((z) => z.id === a.moketojas_id);
    const gavejas = zmones.find((z) => z.id === a.gavejas_id);
    const kam = ivykis === "pazymetas" ? gavejas : moketojas;
    // Ištrintai ar užblokuotai paskyrai laiško nesiunčiame
    if (!kam?.el_pastas || kam.busena !== "aktyvi") return true;

    return siustiLaiska(
      kam.el_pastas,
      atsiskaitymoLaiskas({
        ivykis,
        kelione: (a.kelione as unknown as { pavadinimas: string }).pavadinimas,
        moketojas: moketojas?.vardas ?? "",
        gavejas: gavejas?.vardas ?? "",
        suma: suma(a.suma),
        nuoroda: nuoroda(a.kelione_id, "islaidos"),
      }),
    );
  });
}
