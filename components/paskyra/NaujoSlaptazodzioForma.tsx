"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { PateiktiMygtukas } from "@/components/ui/PateiktiMygtukas";
import { Pranesimas } from "@/components/ui/Pranesimas";
import { SlaptazodzioLaukas } from "@/components/ui/SlaptazodzioLaukas";
import { useTrumpasPranesimas } from "@/components/ui/TrumpiPranesimai";
import { t } from "@/lib/i18n";
import type { FormosBusena } from "@/lib/veiksmai/paskyros";

type Savybes = {
  veiksmas: (busena: FormosBusena, formData: FormData) => Promise<FormosBusena>;
  /** Paskyros puslapyje – dar ir dabartinis slaptažodis (jei paskyra jį turi). */
  suDabartiniu?: boolean;
  mygtukas: string;
  idPriesdelis: string;
};

/** Naujo slaptažodžio forma: atkuriant (P1) ir paskyros puslapyje (P2). */
export function NaujoSlaptazodzioForma({ veiksmas, suDabartiniu = false, mygtukas, idPriesdelis }: Savybes) {
  const [busena, vykdyti] = useActionState<FormosBusena, FormData>(veiksmas, {});
  const [laukai, setLaukai] = useState({ dabartinis: "", slaptazodis: "", pakartotas: "" });
  const rodyti = useTrumpasPranesimas();
  const ankstesne = useRef(busena);

  // Pavyko – trumpas pranešimas ir laukai išvalomi
  useEffect(() => {
    if (busena !== ankstesne.current && busena.pranesimas) {
      rodyti(busena.pranesimas);
      setLaukai({ dabartinis: "", slaptazodis: "", pakartotas: "" });
    }
    ankstesne.current = busena;
  }, [busena, rodyti]);

  return (
    <form action={vykdyti} noValidate className="space-y-4">
      {busena.bendraKlaida && <Pranesimas tipas="klaida">{busena.bendraKlaida}</Pranesimas>}
      {suDabartiniu && (
        <SlaptazodzioLaukas
          id={`${idPriesdelis}-dabartinis`}
          name="dabartinis"
          autoComplete="current-password"
          required
          etikete={t("paskyra.dabartinis")}
          value={laukai.dabartinis}
          onChange={(e) => setLaukai((l) => ({ ...l, dabartinis: e.target.value }))}
          klaida={busena.klaidos?.dabartinis}
        />
      )}
      <SlaptazodzioLaukas
        id={`${idPriesdelis}-naujas`}
        name="slaptazodis"
        autoComplete="new-password"
        required
        etikete={t("atkurimas.naujas")}
        pagalba={t("registracija.slaptazodzioPagalba")}
        value={laukai.slaptazodis}
        onChange={(e) => setLaukai((l) => ({ ...l, slaptazodis: e.target.value }))}
        klaida={busena.klaidos?.slaptazodis}
      />
      <SlaptazodzioLaukas
        id={`${idPriesdelis}-pakartotas`}
        name="pakartotas"
        autoComplete="new-password"
        required
        etikete={t("atkurimas.pakartokite")}
        value={laukai.pakartotas}
        onChange={(e) => setLaukai((l) => ({ ...l, pakartotas: e.target.value }))}
        klaida={busena.klaidos?.pakartotas}
      />
      <PateiktiMygtukas>{mygtukas}</PateiktiMygtukas>
    </form>
  );
}
