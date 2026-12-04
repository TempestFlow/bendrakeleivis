import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Inicialai } from "@/components/ui/Inicialai";
import { Pranesimas } from "@/components/ui/Pranesimas";
import { aktyvusNariai } from "@/lib/demesys";
import { t } from "@/lib/i18n";
import { kelionesSuvestine } from "@/lib/keliones";
import { reikalautiPrisijungimo } from "@/lib/naudotojas";
import { laikoTekstas } from "@/lib/planas";
import { planoIrasai } from "@/lib/planoDuomenys";
import { pokalbioZinutes } from "@/lib/pokalbioDuomenys";
import { DemesioKortele, korteles } from "../ApzvalgosKorteles";
import { PokalbioLangas } from "./PokalbioLangas";

export const metadata: Metadata = { title: t("pokalbis.puslapis") };

type Savybes = { params: Promise<{ id: string }> };

// Grupės pokalbis (R8.1, R8.2, 15 maketas). Kairėje – žinutės ir siuntimo forma,
// dešinėje (tik kompiuteryje) – „Reikia jūsų dėmesio“, artimiausios veiklos ir nariai.
export default async function Pokalbis({ params }: Savybes) {
  const naudotojas = await reikalautiPrisijungimo();
  const { id } = await params;
  const suvestine = await kelionesSuvestine(naudotojas.id, id);
  if (!suvestine) notFound();

  const { kelione } = suvestine;
  const planuojama = kelione.busena === "planuojama";
  const [zinutes, planas] = await Promise.all([pokalbioZinutes(id), planoIrasai(id)]);
  const nariai = aktyvusNariai(suvestine.nariai);
  // Vardai ir pašalintų narių – jų žinutės lieka (N6.4)
  const vardai = Object.fromEntries(suvestine.nariai.map((n) => [n.naudotojasId, n.vardas]));
  const artimiausios = planas.slice(0, 2);

  return (
    <main id="turinys" className="mx-auto w-full max-w-7xl px-4 pt-6 pb-28 md:pb-10">
      <h1 className="sr-only">{t("pokalbis.antraste")}</h1>
      {!planuojama && (
        <Pranesimas tipas="informacija" className="mb-6">
          {t("pokalbis.uzbaigta")}
        </Pranesimas>
      )}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <PokalbioLangas
          kelionesId={id}
          manoId={naudotojas.id}
          zinutes={zinutes}
          vardai={vardai}
          prisijungimas={suvestine.zinutes.prisijungimas}
          galimaRasyti={planuojama}
        />

        <div className="hidden space-y-6 lg:block">
          {planuojama && <DemesioKortele kelionesId={id} irasai={suvestine.demesys} />}

          <section aria-labelledby="artimiausios" className={korteles}>
            <h2 id="artimiausios" className="text-xl font-bold">
              {t("pokalbis.artimiausiosVeiklos")}
            </h2>
            {artimiausios.length === 0 ? (
              <p className="mt-3 text-neutral-600">{t("pokalbis.veikluNera")}</p>
            ) : (
              <ol className="mt-3">
                {artimiausios.map((irasas, i) => {
                  const laikas = laikoTekstas(irasas.laikas);
                  return (
                    <li key={irasas.id} className="flex items-center gap-3 border-t border-neutral-300 py-3">
                      <span aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center rounded-full bg-neutral-900 text-sm font-bold text-white">
                        {i + 1}
                      </span>
                      <span>
                        {laikas ? t("pokalbis.veiklosEilute", { diena: irasas.diena, laikas }) : t("planas.dienaN", { n: irasas.diena })}{" "}
                        {irasas.vieta}
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}
            <Link href={`/keliones/${id}/planas`} className="mt-2 inline-block underline underline-offset-2">
              {t("pokalbis.visasPlanas")}
            </Link>
          </section>

          <section aria-labelledby="pokalbio-nariai" className={korteles}>
            <h2 id="pokalbio-nariai" className="text-xl font-bold">
              {t("pokalbis.nariai", { n: nariai.length })}
            </h2>
            <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-3">
              {nariai.map((n) => (
                <li key={n.naudotojasId} className="flex items-center gap-2">
                  <Inicialai vardas={n.vardas} />
                  {n.vardas}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </main>
  );
}
