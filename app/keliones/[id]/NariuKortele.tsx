"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { Inicialai } from "@/components/ui/Inicialai";
import { PiktogramosMygtukas } from "@/components/ui/Mygtukas";
import { PatvirtinimoLangas } from "@/components/ui/PatvirtinimoLangas";
import { useTrumpasPranesimas } from "@/components/ui/TrumpiPranesimai";
import { sumaSuZenklu } from "@/lib/formatai";
import { t } from "@/lib/i18n";
import { pasalintiNari } from "@/lib/veiksmai/keliones";

export type Narys = {
  id: string;
  vardas: string;
  role: "organizatorius" | "dalyvis";
  balansas: number;
  /** Ar narys turi laukiančių atsiskaitymų (kaip mokėtojas ar gavėjas). */
  laukiaAtsiskaitymu: boolean;
  jus: boolean;
};

type Savybes = { kelionesId: string; nariai: Narys[]; galiSalinti: boolean };

/** C. „Nariai (N)“ su balansais; organizatorius gali pašalinti narį (R3.3, 11 maketas). */
export function NariuKortele({ kelionesId, nariai, galiSalinti }: Savybes) {
  const [salinamas, setSalinamas] = useState<Narys | null>(null);
  const [vykdoma, pradeti] = useTransition();
  const rodyti = useTrumpasPranesimas();

  function patvirtinti() {
    if (!salinamas) return;
    pradeti(async () => {
      const rezultatas = await pasalintiNari(kelionesId, salinamas.id);
      setSalinamas(null);
      if (rezultatas.ok) {
        rodyti(t("nariai.pasalintas"));
        if (rezultatas.ispejimas) rodyti(rezultatas.ispejimas, "ispejimas");
      }
      else rodyti(rezultatas.klaida, "klaida");
    });
  }

  return (
    <section aria-labelledby="nariai" className="rounded-lg border-2 border-neutral-900 bg-white p-5">
      <h2 id="nariai" className="mb-2 text-xl font-bold">
        {t("nariai.antraste", { n: nariai.length })}
      </h2>
      <ul>
        {nariai.map((n) => {
          // Šalinti galima tik atsiskaičiusį narį: balansas 0,00 € ir nėra laukiančių
          // atsiskaitymų (verslo taisyklė 8). Tą patį tikrina DB funkcija pasalinti_nari.
          const neatsiskaites = Math.abs(n.balansas) > 0.004 || n.laukiaAtsiskaitymu;
          const kliutiesId = `nario-kliutis-${n.id}`;
          return (
            <li key={n.id} className="flex items-center gap-3 border-t border-neutral-300 py-3">
              <Inicialai vardas={n.vardas} dydis="did" />
              <div className="min-w-0 flex-1">
                <p className="font-bold break-words">{n.jus ? t("nariai.jus", { vardas: n.vardas }) : n.vardas}</p>
                <p className="text-sm text-neutral-600">{n.role === "organizatorius" ? t("nariai.organizatorius") : t("nariai.dalyvis")}</p>
              </div>
              <p className="font-bold whitespace-nowrap tabular-nums">
                <span className="sr-only">{t("nariai.balansas", { suma: "" })}</span>
                {sumaSuZenklu(n.balansas)}
              </p>
              {galiSalinti && (
                <div className="w-11 shrink-0">
                  {n.role !== "organizatorius" && (
                    <>
                      <PiktogramosMygtukas
                        etikete={t("nariai.pasalinti", { vardas: n.vardas })}
                        disabled={neatsiskaites}
                        aria-describedby={neatsiskaites ? kliutiesId : undefined}
                        onClick={() => setSalinamas(n)}
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                      </PiktogramosMygtukas>
                      {neatsiskaites && (
                        <span id={kliutiesId} className="sr-only">
                          {t("nariai.negalimaPasalinti", { vardas: n.vardas })}
                        </span>
                      )}
                    </>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-sm text-neutral-600">{t("nariai.paaiskinimas")}</p>

      <PatvirtinimoLangas
        atidarytas={salinamas !== null}
        antraste={t("nariai.salintiAntraste")}
        tekstas={t("nariai.salintiTekstas", { vardas: salinamas?.vardas ?? "" })}
        patvirtintiTekstas={t("nariai.salinti")}
        pavojingas
        vykdoma={vykdoma}
        onPatvirtinti={patvirtinti}
        onAtsaukti={() => setSalinamas(null)}
      />
    </section>
  );
}
