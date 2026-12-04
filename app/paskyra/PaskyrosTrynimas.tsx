"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { Mygtukas } from "@/components/ui/Mygtukas";
import { PatvirtinimoLangas } from "@/components/ui/PatvirtinimoLangas";
import { Pranesimas } from "@/components/ui/Pranesimas";
import { t } from "@/lib/i18n";
import { istrintiPaskyra } from "@/lib/veiksmai/paskyros";

type Savybes = {
  /** Neužbaigtos kelionės, kurias naudotojas organizuoja – kol jų yra, ištrinti negalima. */
  organizuojamos: string[];
};

/** Paskyros ištrynimas (P2) – tik su patvirtinimu, nes veiksmas negrįžtamas (N4.2). */
export function PaskyrosTrynimas({ organizuojamos }: Savybes) {
  const [atidarytas, setAtidarytas] = useState(false);
  const [klaida, setKlaida] = useState<string | null>(null);
  const [vykdoma, pradeti] = useTransition();
  const negalima = organizuojamos.length > 0;

  function patvirtinti() {
    pradeti(async () => {
      // Pavykus serverio veiksmas nukreipia į prisijungimo langą
      const rezultatas = await istrintiPaskyra();
      setAtidarytas(false);
      if (rezultatas?.bendraKlaida) setKlaida(rezultatas.bendraKlaida);
    });
  }

  return (
    <div className="space-y-4">
      <p>{t("paskyra.trynimoTekstas")}</p>
      {negalima && (
        <Pranesimas tipas="ispejimas" role="none">
          <span id="trynimo-kliutis">
            {t("paskyra.organizuojate", { pavadinimai: organizuojamos.map((p) => `„${p}“`).join(", ") })}
          </span>
        </Pranesimas>
      )}
      {klaida && <Pranesimas tipas="klaida">{klaida}</Pranesimas>}
      <Mygtukas
        variantas="pavojingas"
        ikona={<Trash2 aria-hidden="true" className="size-4" />}
        disabled={negalima}
        aria-describedby={negalima ? "trynimo-kliutis" : undefined}
        onClick={() => setAtidarytas(true)}
      >
        {t("paskyra.istrinti")}
      </Mygtukas>
      <PatvirtinimoLangas
        atidarytas={atidarytas}
        antraste={t("paskyra.patvirtinimoAntraste")}
        tekstas={t("paskyra.patvirtinimoTekstas")}
        patvirtintiTekstas={t("paskyra.istrinti")}
        pavojingas
        vykdoma={vykdoma}
        onPatvirtinti={patvirtinti}
        onAtsaukti={() => setAtidarytas(false)}
      />
    </div>
  );
}
