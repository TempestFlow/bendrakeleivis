"use client";

import { useState } from "react";
import { Mygtukas } from "@/components/ui/Mygtukas";
import { PatvirtinimoLangas } from "@/components/ui/PatvirtinimoLangas";
import { useTrumpasPranesimas } from "@/components/ui/TrumpiPranesimai";
import { t } from "@/lib/i18n";

/** Peržiūros lango dalis, kuriai reikia naršyklės: patvirtinimo langas ir trumpi pranešimai. */
export function PerziurosValdikliai() {
  const [atidarytas, setAtidarytas] = useState(false);
  const rodyti = useTrumpasPranesimas();

  return (
    <div className="flex flex-wrap gap-3">
      <Mygtukas onClick={() => rodyti(t("kurimas.sekme"))}>{t("kurimas.rodytiTrumpaPranesima")}</Mygtukas>
      <Mygtukas onClick={() => setAtidarytas(true)}>{t("kurimas.atidarytiPatvirtinima")}</Mygtukas>
      <PatvirtinimoLangas
        atidarytas={atidarytas}
        antraste={t("kurimas.patvirtinimoAntraste")}
        tekstas={t("kurimas.patvirtinimoTekstas")}
        patvirtintiTekstas={t("kurimas.patvirtinimoMygtukas")}
        pavojingas
        onPatvirtinti={() => {
          setAtidarytas(false);
          rodyti(t("kurimas.patvirtinta"));
        }}
        onAtsaukti={() => {
          setAtidarytas(false);
          rodyti(t("kurimas.atsaukta"), "informacija");
        }}
      />
    </div>
  );
}
