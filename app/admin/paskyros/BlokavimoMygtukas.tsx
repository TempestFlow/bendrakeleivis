"use client";

import { useState, useTransition } from "react";
import { Mygtukas } from "@/components/ui/Mygtukas";
import { PatvirtinimoLangas } from "@/components/ui/PatvirtinimoLangas";
import { useTrumpasPranesimas } from "@/components/ui/TrumpiPranesimai";
import { t } from "@/lib/i18n";
import { blokuotiPaskyra } from "@/lib/veiksmai/administravimas";

type Savybes = { id: string; vardas: string; elPastas: string };

/** „Blokuoti“ su patvirtinimo langu (16 maketas). Užblokuotos paskyros atblokuoti negalima. */
export function BlokavimoMygtukas({ id, vardas, elPastas }: Savybes) {
  const [atidarytas, setAtidarytas] = useState(false);
  const [vykdoma, pradeti] = useTransition();
  const rodyti = useTrumpasPranesimas();

  function patvirtinti() {
    pradeti(async () => {
      const rezultatas = await blokuotiPaskyra(id);
      setAtidarytas(false);
      if (rezultatas.ok) rodyti(t("administravimas.uzblokuota"));
      else rodyti(rezultatas.klaida, "klaida");
    });
  }

  return (
    <>
      <Mygtukas
        variantas={atidarytas ? "pagrindinis" : "antrinis"}
        aria-label={t("administravimas.blokuotiNaudotoja", { vardas })}
        onClick={() => setAtidarytas(true)}
      >
        {t("administravimas.blokuoti")}
      </Mygtukas>
      <PatvirtinimoLangas
        atidarytas={atidarytas}
        antraste={t("administravimas.blokuotiAntraste")}
        tekstas={t("administravimas.blokuotiTekstas", { vardas, elPastas })}
        patvirtintiTekstas={t("administravimas.blokuoti")}
        pavojingas
        vykdoma={vykdoma}
        onPatvirtinti={patvirtinti}
        onAtsaukti={() => setAtidarytas(false)}
      />
    </>
  );
}
