"use client";

import { useActionState, useState } from "react";
import { PateiktiMygtukas } from "@/components/ui/PateiktiMygtukas";
import { Pranesimas } from "@/components/ui/Pranesimas";
import { TekstoLaukas } from "@/components/ui/TekstoLaukas";
import { t } from "@/lib/i18n";
import { atkurtiSlaptazodi, type FormosBusena } from "@/lib/veiksmai/paskyros";

export function AtkurimoForma() {
  const [busena, veiksmas] = useActionState<FormosBusena, FormData>(atkurtiSlaptazodi, {});
  const [elPastas, setElPastas] = useState("");

  return (
    <form action={veiksmas} noValidate className="space-y-4">
      {busena.bendraKlaida && <Pranesimas tipas="klaida">{busena.bendraKlaida}</Pranesimas>}
      {busena.pranesimas && <Pranesimas tipas="sekme">{busena.pranesimas}</Pranesimas>}
      <TekstoLaukas
        id="atkurimo-el-pastas"
        name="elPastas"
        type="email"
        autoComplete="email"
        required
        etikete={t("prisijungimas.elPastas")}
        placeholder={t("prisijungimas.elPastasPavyzdys")}
        value={elPastas}
        onChange={(e) => setElPastas(e.target.value)}
        klaida={busena.klaidos?.elPastas}
      />
      <PateiktiMygtukas>{t("atkurimas.mygtukas")}</PateiktiMygtukas>
    </form>
  );
}
