import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Plus } from "lucide-react";
import { ApvalusVeiksmas } from "@/components/isdestymas/ApvalusVeiksmas";
import { VirsutineJuosta } from "@/components/isdestymas/VirsutineJuosta";
import { mygtukoKlases } from "@/components/ui/Mygtukas";
import { palygintiLietuviskai } from "@/lib/formatai";
import { t } from "@/lib/i18n";
import { manoKelioniuSuvestine, virsutinesJuostosDuomenys } from "@/lib/keliones";
import { reikalautiPrisijungimo } from "@/lib/naudotojas";
import { KelionesKortele, UzbaigtosKelionesEilute } from "./KelionesKortele";
import { KvietimoKodoForma } from "./KvietimoKodoForma";
import { NaujosKelionesForma } from "./NaujosKelionesForma";

export const metadata: Metadata = { title: t("keliones.antraste") };

type Savybes = { searchParams: Promise<{ nauja?: string }> };

// „Mano kelionės“ (R2.2, 10 maketas): tik kelionės, kuriose naudotojo narystė aktyvi (riboja RLS).
// Naujos kelionės forma atsidaro adresu /keliones?nauja=1 – veikia ir be JavaScript.
export default async function ManoKeliones({ searchParams }: Savybes) {
  const naudotojas = await reikalautiPrisijungimo();
  if (naudotojas.sistemosRole === "administratorius") redirect("/admin/paskyros");
  const { nauja } = await searchParams;
  const formaAtidaryta = nauja === "1";

  const [suvestines, juosta] = await Promise.all([manoKelioniuSuvestine(naudotojas.id), virsutinesJuostosDuomenys(naudotojas)]);
  const planuojamos = suvestines
    .filter((s) => s.kelione.busena === "planuojama")
    .sort((a, b) => palygintiLietuviskai(a.kelione.pavadinimas, b.kelione.pavadinimas));
  const uzbaigtos = suvestines
    .filter((s) => s.kelione.busena === "uzbaigta")
    .sort((a, b) => (b.kelione.uzbaigimoData ?? "").localeCompare(a.kelione.uzbaigimoData ?? ""));

  return (
    <>
      <VirsutineJuosta {...juosta} />
      <main id="turinys" className="mx-auto w-full max-w-7xl px-4 pt-6 pb-28 md:pb-10">
        <div className={`grid gap-8 ${formaAtidaryta ? "lg:grid-cols-[minmax(0,1fr)_380px]" : ""}`}>
          {/* Telefone forma rodoma pirma, kad atsidariusi būtų matoma iškart */}
          {formaAtidaryta && (
            <div className="lg:order-last">
              <NaujosKelionesForma />
            </div>
          )}

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="mr-auto text-3xl font-bold">{t("keliones.antraste")}</h1>
              <KvietimoKodoForma />
              {!formaAtidaryta && (
                // Telefone tas pats veiksmas – apvalus „+“ apačioje (17 maketas)
                <div className="hidden md:block">
                  <Link href="/keliones?nauja=1" className={mygtukoKlases("pagrindinis")}>
                    <Plus aria-hidden="true" className="size-4" />
                    {t("keliones.naujaKelione")}
                  </Link>
                </div>
              )}
            </div>

            {suvestines.length === 0 && <p className="mt-8 max-w-xl text-neutral-700">{t("keliones.tuscia")}</p>}

            {planuojamos.length > 0 && (
              <section aria-labelledby="planuojamos" className="mt-6">
                <h2 id="planuojamos" className="mb-3 text-xl font-bold">
                  {t("keliones.planuojamos", { n: planuojamos.length })}
                </h2>
                <div className="grid gap-6 md:grid-cols-2">
                  {planuojamos.map((s) => (
                    <KelionesKortele key={s.kelione.id} suvestine={s} naudotojasId={naudotojas.id} />
                  ))}
                </div>
              </section>
            )}

            {uzbaigtos.length > 0 && (
              <section aria-labelledby="uzbaigtos" className="mt-8">
                <h2 id="uzbaigtos" className="mb-3 text-xl font-bold">
                  {t("keliones.uzbaigtos", { n: uzbaigtos.length })}
                </h2>
                <div className="space-y-4">
                  {uzbaigtos.map((s) => (
                    <UzbaigtosKelionesEilute key={s.kelione.id} suvestine={s} />
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      </main>
      {!formaAtidaryta && <ApvalusVeiksmas href="/keliones?nauja=1" etikete={t("keliones.naujaKelione")} />}
    </>
  );
}
