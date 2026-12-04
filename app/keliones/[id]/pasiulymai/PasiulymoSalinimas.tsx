"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Mygtukas, PiktogramosMygtukas } from "@/components/ui/Mygtukas";
import { PatvirtinimoLangas } from "@/components/ui/PatvirtinimoLangas";
import { t } from "@/lib/i18n";
import { pasalintiPasiulyma } from "@/lib/veiksmai/pasiulymai";
import { useVeiksmas } from "@/components/ui/useVeiksmas";

type Savybes = { kelionesId: string; pasiulymasId: string; pavadinimas: string; tikPiktograma?: boolean };

/** Savo pasiūlymo ištrynimas su patvirtinimu (R4.3). Šalinimas visur – šiukšliadėžė (N3.3). */
export function PasiulymoSalinimas({ kelionesId, pasiulymasId, pavadinimas, tikPiktograma = false }: Savybes) {
  const [atidarytas, setAtidarytas] = useState(false);
  const { vykdoma, vykdyti } = useVeiksmas();
  const etikete = t("pasiulymai.salintiEtikete", { pavadinimas });

  return (
    <>
      {tikPiktograma ? (
        <PiktogramosMygtukas etikete={etikete} onClick={() => setAtidarytas(true)}>
          <Trash2 aria-hidden="true" className="size-4" />
        </PiktogramosMygtukas>
      ) : (
        <Mygtukas aria-label={etikete} ikona={<Trash2 aria-hidden="true" className="size-4" />} onClick={() => setAtidarytas(true)}>
          {t("pasiulymai.salinti")}
        </Mygtukas>
      )}
      <PatvirtinimoLangas
        atidarytas={atidarytas}
        antraste={t("pasiulymai.salintiAntraste")}
        tekstas={t("pasiulymai.salintiTekstas", { pavadinimas })}
        patvirtintiTekstas={t("pasiulymai.istrinti")}
        pavojingas
        vykdoma={vykdoma}
        onPatvirtinti={() => vykdyti(() => pasalintiPasiulyma(kelionesId, pasiulymasId), () => setAtidarytas(false))}
        onAtsaukti={() => setAtidarytas(false)}
      />
    </>
  );
}
