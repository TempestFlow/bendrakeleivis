"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { PateiktiMygtukas } from "@/components/ui/PateiktiMygtukas";
import { Pranesimas } from "@/components/ui/Pranesimas";
import { TekstoLaukas } from "@/components/ui/TekstoLaukas";
import { useTrumpasPranesimas } from "@/components/ui/TrumpiPranesimai";
import { t } from "@/lib/i18n";
import { keistiVarda, type FormosBusena } from "@/lib/veiksmai/paskyros";

export function VardoForma({ vardas }: { vardas: string }) {
  const [busena, veiksmas] = useActionState<FormosBusena, FormData>(keistiVarda, {});
  const [reiksme, setReiksme] = useState(vardas);
  const rodyti = useTrumpasPranesimas();
  const ankstesne = useRef(busena);

  useEffect(() => {
    if (busena !== ankstesne.current && busena.pranesimas) rodyti(busena.pranesimas);
    ankstesne.current = busena;
  }, [busena, rodyti]);

  return (
    <form action={veiksmas} noValidate className="space-y-4">
      {busena.bendraKlaida && <Pranesimas tipas="klaida">{busena.bendraKlaida}</Pranesimas>}
      <TekstoLaukas
        id="paskyros-vardas"
        name="vardas"
        autoComplete="given-name"
        required
        maxLength={100}
        etikete={t("paskyra.vardas")}
        value={reiksme}
        onChange={(e) => setReiksme(e.target.value)}
        klaida={busena.klaidos?.vardas}
      />
      <PateiktiMygtukas>{t("paskyra.issaugotiVarda")}</PateiktiMygtukas>
    </form>
  );
}
