import type { ReactNode } from "react";
import { notFound, redirect } from "next/navigation";
import { KelionesAntraste } from "@/components/isdestymas/KelionesAntraste";
import { KelionesSkirtukai } from "@/components/isdestymas/KelionesSkirtukai";
import { RealausLaikoAtnaujinimas } from "@/components/isdestymas/RealausLaikoAtnaujinimas";
import { VirsutineJuosta } from "@/components/isdestymas/VirsutineJuosta";
import { aktyvusNariai, datuBalsavimas, skirtukuSkaitikliai } from "@/lib/demesys";
import { kelionesSuvestine, virsutinesJuostosDuomenys } from "@/lib/keliones";
import { reikalautiPrisijungimo } from "@/lib/naudotojas";

type Savybes = { children: ReactNode; params: Promise<{ id: string }> };

// Bendras visų kelionės langų išdėstymas: viršutinė juosta, kelionės antraštė ir skirtukai.
// Kelionę mato tik aktyvūs jos nariai (RLS); kitiems – „Kelionė nerasta“ (TA45).
export default async function KelionesIsdestymas({ children, params }: Savybes) {
  const naudotojas = await reikalautiPrisijungimo();
  if (naudotojas.sistemosRole === "administratorius") redirect("/admin/paskyros");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const [suvestine, juosta] = await Promise.all([kelionesSuvestine(naudotojas.id, id), virsutinesJuostosDuomenys(naudotojas)]);
  if (!suvestine) notFound();
  const { kelione } = suvestine;

  return (
    <>
      <VirsutineJuosta {...juosta} slepetiTelefone />
      <KelionesAntraste
        pranesimai={juosta.pranesimai}
        kelione={{
          id: kelione.id,
          pavadinimas: kelione.pavadinimas,
          busena: kelione.busena,
          kryptis: kelione.kryptis,
          pradziosData: kelione.pradziosData,
          pabaigosData: kelione.pabaigosData,
          datuBalsavimas: datuBalsavimas(kelione, suvestine.nariai, suvestine.pasiulymai),
          nariai: aktyvusNariai(suvestine.nariai).map((n) => n.vardas),
          galiPakviesti: suvestine.manoRole === "organizatorius" && kelione.busena === "planuojama",
        }}
      />
      <KelionesSkirtukai kelionesId={kelione.id} skaitikliai={skirtukuSkaitikliai(suvestine.demesys)} zinutes={suvestine.zinutes} />
      {/* Kitų narių pakeitimai parodomi be perkrovimo (N5.2), nutrūkus ryšiui – įspėjimas (N11.6) */}
      <RealausLaikoAtnaujinimas kelionesId={kelione.id} />
      {children}
    </>
  );
}
