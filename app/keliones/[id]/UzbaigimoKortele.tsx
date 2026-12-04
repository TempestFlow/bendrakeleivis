"use client";

import { useState, useTransition } from "react";
import { Mygtukas } from "@/components/ui/Mygtukas";
import { PatvirtinimoLangas } from "@/components/ui/PatvirtinimoLangas";
import { useTrumpasPranesimas } from "@/components/ui/TrumpiPranesimai";
import { sumaSuZenklu } from "@/lib/formatai";
import { t } from "@/lib/i18n";
import { uzbaigtiKelione } from "@/lib/veiksmai/keliones";

type Savybes = {
  kelionesId: string;
  /** Nariai, kurių balansas ≠ 0 – apie juos perspėjama prieš užbaigiant (R2.3). */
  skolos: { vardas: string; balansas: number }[];
};

/** „Kelionės užbaigimas“ (R2.3, 11 maketas). Užbaigta kelionė lieka tik peržiūrai. */
export function UzbaigimoKortele({ kelionesId, skolos }: Savybes) {
  const [atidarytas, setAtidarytas] = useState(false);
  const [vykdoma, pradeti] = useTransition();
  const rodyti = useTrumpasPranesimas();

  const perspejimas = skolos.length
    ? `${t("uzbaigimas.skolos", { skolos: skolos.map((s) => `${s.vardas} ${sumaSuZenklu(s.balansas)}`).join(", ") })} `
    : "";

  function patvirtinti() {
    pradeti(async () => {
      const rezultatas = await uzbaigtiKelione(kelionesId);
      setAtidarytas(false);
      if (rezultatas.ok) rodyti(t("uzbaigimas.uzbaigta"));
      else rodyti(rezultatas.klaida, "klaida");
    });
  }

  return (
    <section aria-labelledby="uzbaigimas" className="rounded-lg border-2 border-neutral-900 bg-white p-5">
      <h2 id="uzbaigimas" className="mb-2 text-xl font-bold">
        {t("uzbaigimas.antraste")}
      </h2>
      <p className="text-neutral-700">{t("uzbaigimas.tekstas")}</p>
      <div className="mt-4 flex justify-end">
        <Mygtukas onClick={() => setAtidarytas(true)}>{t("uzbaigimas.mygtukas")}</Mygtukas>
      </div>
      <PatvirtinimoLangas
        atidarytas={atidarytas}
        antraste={t("uzbaigimas.patvirtinimoAntraste")}
        tekstas={perspejimas + t("uzbaigimas.patvirtinimoTekstas")}
        patvirtintiTekstas={t("uzbaigimas.mygtukas")}
        pavojingas
        vykdoma={vykdoma}
        onPatvirtinti={patvirtinti}
        onAtsaukti={() => setAtidarytas(false)}
      />
    </section>
  );
}
