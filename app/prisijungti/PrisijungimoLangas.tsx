import { VirsutineJuosta } from "@/components/isdestymas/VirsutineJuosta";
import { Pranesimas } from "@/components/ui/Pranesimas";
import { t } from "@/lib/i18n";
import type { KvietimoInformacija } from "@/lib/kvietimai";
import { PrisijungimoForma } from "./PrisijungimoForma";
import { RegistracijosForma } from "./RegistracijosForma";

type Savybes = {
  /** Jei langas atidarytas iš kvietimo nuorodos – juosta viršuje (09 maketas). */
  kvietimas?: KvietimoInformacija;
  grizti?: string;
  uzblokuota?: boolean;
};

/** Langas „Prisijungimas ir registracija“ (09 maketas): dvi kortelės greta, telefone – viena po kita. */
export function PrisijungimoLangas({ kvietimas, grizti, uzblokuota }: Savybes) {
  const kodas = kvietimas?.kodas;
  return (
    <>
      <VirsutineJuosta />
      <main id="turinys" className="mx-auto w-full max-w-5xl px-4 py-6 md:py-8">
        <h1 className="sr-only">{t("prisijungimas.puslapis")}</h1>

        {kvietimas && (
          <Pranesimas tipas="informacija" className="mb-6 text-base">
            <p>
              <strong>
                {t("kvietimas.juosta", { organizatorius: kvietimas.organizatorius, pavadinimas: kvietimas.pavadinimas })}
              </strong>{" "}
              <span className="text-neutral-600">({t("kelione.nariai", { n: kvietimas.nariuSkaicius })})</span>
            </p>
            <p>{t("kvietimas.juostaPaaiskinimas")}</p>
          </Pranesimas>
        )}

        {uzblokuota && (
          <Pranesimas tipas="klaida" className="mb-6">
            {t("prisijungimas.uzblokuota")}
          </Pranesimas>
        )}

        <div className="grid gap-6 md:grid-cols-2 md:gap-8">
          <section aria-labelledby="prisijungimo-antraste" className="rounded-lg border-2 border-neutral-900 bg-white p-5 md:p-7">
            <h2 id="prisijungimo-antraste" className="mb-4 text-2xl font-bold">
              {t("prisijungimas.antraste")}
            </h2>
            <PrisijungimoForma kvietimas={kodas} grizti={grizti} />
          </section>

          <section aria-labelledby="registracijos-antraste" className="rounded-lg border-2 border-neutral-900 bg-white p-5 md:p-7">
            <h2 id="registracijos-antraste" className="mb-4 text-2xl font-bold">
              {t("registracija.antraste")}
            </h2>
            <RegistracijosForma kvietimas={kodas} grizti={grizti} />
          </section>
        </div>
      </main>
    </>
  );
}
