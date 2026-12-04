"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { PateiktiMygtukas } from "@/components/ui/PateiktiMygtukas";
import { Pranesimas } from "@/components/ui/Pranesimas";
import { SlaptazodzioLaukas } from "@/components/ui/SlaptazodzioLaukas";
import { TekstoLaukas } from "@/components/ui/TekstoLaukas";
import { t } from "@/lib/i18n";
import { prisijungti, prisijungtiSuGoogle, type FormosBusena } from "@/lib/veiksmai/paskyros";

type Savybes = { kvietimas?: string; grizti?: string };

/** Kairė 09 maketo kortelė: „Google“ ir prisijungimas el. paštu. */
export function PrisijungimoForma({ kvietimas, grizti }: Savybes) {
  const [busena, veiksmas] = useActionState<FormosBusena, FormData>(prisijungti, {});
  const [googleBusena, googleVeiksmas] = useActionState<FormosBusena, FormData>(prisijungtiSuGoogle, {});
  // Valdomi laukai – po klaidos įvesti duomenys lieka (N4.1)
  const [elPastas, setElPastas] = useState("");
  const [slaptazodis, setSlaptazodis] = useState("");

  const pasleptiLaukai = (
    <>
      {kvietimas && <input type="hidden" name="kvietimas" value={kvietimas} />}
      {grizti && <input type="hidden" name="grizti" value={grizti} />}
    </>
  );

  return (
    <>
      <form action={googleVeiksmas}>
        {pasleptiLaukai}
        <PateiktiMygtukas variantas="antrinis" className="w-full">
          <span aria-hidden="true" className="grid size-6 place-items-center rounded-full border border-neutral-900 text-xs font-bold">
            G
          </span>
          {t("prisijungimas.google")}
        </PateiktiMygtukas>
        <p className="mt-2 text-sm text-neutral-600">{t("prisijungimas.googlePaaiskinimas")}</p>
        {googleBusena.bendraKlaida && (
          <Pranesimas tipas="klaida" className="mt-3">
            {googleBusena.bendraKlaida}
          </Pranesimas>
        )}
      </form>

      <div className="my-5 flex items-center gap-3 text-sm text-neutral-600" aria-hidden="true">
        <span className="h-px flex-1 bg-neutral-300" />
        {t("prisijungimas.arbaElPastu")}
        <span className="h-px flex-1 bg-neutral-300" />
      </div>

      <form action={veiksmas} noValidate className="space-y-4">
        {pasleptiLaukai}
        {busena.bendraKlaida && <Pranesimas tipas="klaida">{busena.bendraKlaida}</Pranesimas>}
        <TekstoLaukas
          id="prisijungimo-el-pastas"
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
        <SlaptazodzioLaukas
          id="prisijungimo-slaptazodis"
          name="slaptazodis"
          autoComplete="current-password"
          required
          etikete={t("prisijungimas.slaptazodis")}
          value={slaptazodis}
          onChange={(e) => setSlaptazodis(e.target.value)}
          klaida={busena.klaidos?.slaptazodis}
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/prisijungti/atkurti" className="inline-flex min-h-11 items-center underline underline-offset-2">
            {t("prisijungimas.pamirsote")}
          </Link>
          <PateiktiMygtukas>{t("prisijungimas.mygtukas")}</PateiktiMygtukas>
        </div>
      </form>
    </>
  );
}
