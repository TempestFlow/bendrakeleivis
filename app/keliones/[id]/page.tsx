import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Pranesimas } from "@/components/ui/Pranesimas";
import { aktyvusNariai } from "@/lib/demesys";
import { data } from "@/lib/formatai";
import { t } from "@/lib/i18n";
import { kelionesSuvestine } from "@/lib/keliones";
import { reikalautiPrisijungimo } from "@/lib/naudotojas";
import { svetainesAdresas } from "@/lib/aplinka";
import { sukurtiSupabase } from "@/lib/supabase/server";
import { DemesioKortele, NusprestaKortele } from "./ApzvalgosKorteles";
import { KvietimoKortele } from "./KvietimoKortele";
import { NariuKortele } from "./NariuKortele";
import { RezervacijuKortele, type Rezervacija } from "./RezervacijuKortele";
import { UzbaigimoKortele } from "./UzbaigimoKortele";

export const metadata: Metadata = { title: t("apzvalga.puslapis") };

type Savybes = { params: Promise<{ id: string }> };

/** „booking.com/…“ – trumpas nuorodos vaizdas sąraše. */
function trumpaNuoroda(nuoroda: string): string {
  try {
    const url = new URL(nuoroda);
    const kelias = url.pathname.length > 1 || url.search ? "/…" : "";
    return url.hostname.replace(/^www\./, "") + kelias;
  } catch {
    return nuoroda;
  }
}

// Kelionės apžvalga (R2.2, 11 maketas). Antraštę ir skirtukus piešia layout.tsx.
export default async function KelionesApzvalga({ params }: Savybes) {
  const naudotojas = await reikalautiPrisijungimo();
  const { id } = await params;
  const suvestine = await kelionesSuvestine(naudotojas.id, id);
  if (!suvestine) notFound();

  const { kelione } = suvestine;
  const planuojama = kelione.busena === "planuojama";
  const organizatorius = suvestine.manoRole === "organizatorius";
  const tvarko = organizatorius && planuojama;

  const supabase = await sukurtiSupabase();
  const [rezervacijos, kvietimas] = await Promise.all([
    supabase.from("rezervacijos_nuoroda").select("id, pavadinimas, nuoroda").eq("kelione_id", id),
    // Bendra (be el. pašto) dar galiojanti kvietimo nuoroda – ją mato tik organizatorius (RLS)
    tvarko
      ? supabase
          .from("kvietimas")
          .select("kodas, galiojimo_data")
          .eq("kelione_id", id)
          .is("el_pastas", null)
          .gt("galiojimo_data", new Date().toISOString())
          .order("galiojimo_data", { ascending: false })
          .limit(1)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const nariai = aktyvusNariai(suvestine.nariai).map((n) => ({
    id: n.naudotojasId,
    vardas: n.vardas,
    role: n.role,
    balansas: suvestine.balansai.get(n.naudotojasId) ?? 0,
    laukiaAtsiskaitymu: suvestine.atsiskaitymai.some((a) => a.moketojasId === n.naudotojasId || a.gavejasId === n.naudotojasId),
    jus: n.naudotojasId === naudotojas.id,
  }));
  // Perspėjimui prieš užbaigiant – visi nariai (ir pašalinti) su nenuliniu balansu
  const skolos = suvestine.nariai
    .map((n) => ({ vardas: n.vardas, balansas: suvestine.balansai.get(n.naudotojasId) ?? 0 }))
    .filter((n) => Math.abs(n.balansas) >= 0.005);

  // Rikiuojama pagal lietuvių abėcėlę (N1.3) – DB rikiuotų pagal savo taisykles
  const rezervacijuSarasas: Rezervacija[] = ((rezervacijos.data ?? []) as Omit<Rezervacija, "trumpa">[])
    .map((r) => ({ ...r, trumpa: trumpaNuoroda(r.nuoroda) }))
    .sort((a, b) => a.pavadinimas.localeCompare(b.pavadinimas, "lt"));

  return (
    <main id="turinys" className="mx-auto w-full max-w-7xl px-4 pt-6 pb-28 md:pb-10">
      {!planuojama && kelione.uzbaigimoData && (
        <Pranesimas tipas="informacija" className="mb-6">
          {t("apzvalga.uzbaigta", { data: data(kelione.uzbaigimoData) })}
        </Pranesimas>
      )}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="space-y-6">
          {planuojama && <DemesioKortele kelionesId={id} irasai={suvestine.demesys} />}
          <NusprestaKortele kelione={kelione} pasiulymai={suvestine.pasiulymai} />
          <RezervacijuKortele kelionesId={id} rezervacijos={rezervacijuSarasas} galiTvarkyti={tvarko} />
        </div>
        <div className="space-y-6">
          <NariuKortele kelionesId={id} nariai={nariai} galiSalinti={tvarko} />
          {tvarko && (
            <KvietimoKortele
              kelionesId={id}
              kvietimas={
                kvietimas.data
                  ? { nuoroda: `${svetainesAdresas()}/k/${kvietimas.data.kodas}`, galiojaIki: kvietimas.data.galiojimo_data }
                  : null
              }
            />
          )}
          {tvarko && <UzbaigimoKortele kelionesId={id} skolos={skolos} />}
        </div>
      </div>
    </main>
  );
}
