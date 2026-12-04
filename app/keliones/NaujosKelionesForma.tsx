"use client";

import { useActionState, useState, type ChangeEvent } from "react";
import Link from "next/link";
import { Info } from "lucide-react";
import { mygtukoKlases } from "@/components/ui/Mygtukas";
import { PateiktiMygtukas } from "@/components/ui/PateiktiMygtukas";
import { Pranesimas } from "@/components/ui/Pranesimas";
import { TekstoLaukas } from "@/components/ui/TekstoLaukas";
import { t } from "@/lib/i18n";
import { sukurtiKelione } from "@/lib/veiksmai/keliones";
import type { FormosBusena } from "@/lib/veiksmai/paskyros";

/** „Nauja kelionė“ (10 maketas, dešinė kortelė). Kryptis ir datos nebūtinos (R2.1). */
export function NaujosKelionesForma() {
  const [busena, veiksmas] = useActionState<FormosBusena, FormData>(sukurtiKelione, {});
  // Valdomi laukai – po klaidos įvesti duomenys lieka (N4.1)
  const [laukai, setLaukai] = useState({ pavadinimas: "", kryptis: "", pradzia: "", pabaiga: "" });
  const keisti = (laukas: keyof typeof laukai) => (e: ChangeEvent<HTMLInputElement>) =>
    setLaukai((l) => ({ ...l, [laukas]: e.target.value }));
  const klaidos = busena.klaidos ?? {};

  return (
    <section aria-labelledby="naujos-keliones-antraste" className="rounded-lg border-2 border-neutral-900 bg-white p-5 md:p-6">
      <h2 id="naujos-keliones-antraste" className="mb-4 text-2xl font-bold">
        {t("naujaKelione.antraste")}
      </h2>
      <form action={veiksmas} noValidate className="space-y-4">
        {busena.bendraKlaida && <Pranesimas tipas="klaida">{busena.bendraKlaida}</Pranesimas>}
        <TekstoLaukas
          id="keliones-pavadinimas"
          name="pavadinimas"
          required
          maxLength={100}
          autoFocus
          etikete={t("naujaKelione.pavadinimas")}
          placeholder={t("naujaKelione.pavadinimasPavyzdys")}
          value={laukai.pavadinimas}
          onChange={keisti("pavadinimas")}
          klaida={klaidos.pavadinimas}
        />
        <TekstoLaukas
          id="keliones-kryptis"
          name="kryptis"
          maxLength={100}
          etikete={t("naujaKelione.kryptis")}
          placeholder={t("naujaKelione.kryptisPavyzdys")}
          value={laukai.kryptis}
          onChange={keisti("kryptis")}
          klaida={klaidos.kryptis}
        />
        <fieldset>
          <legend className="mb-1 text-sm font-medium">{t("naujaKelione.datos")}</legend>
          <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-2">
            <TekstoLaukas
              id="keliones-pradzia"
              name="pradzia"
              inputMode="numeric"
              autoComplete="off"
              maxLength={10}
              placeholder={t("naujaKelione.datosFormatas")}
              etikete={t("naujaKelione.pradzia")}
              etiketesKlases="sr-only"
              value={laukai.pradzia}
              onChange={keisti("pradzia")}
              klaida={klaidos.pradzia}
            />
            <span aria-hidden="true" className="pt-2.5">
              –
            </span>
            <TekstoLaukas
              id="keliones-pabaiga"
              name="pabaiga"
              inputMode="numeric"
              autoComplete="off"
              maxLength={10}
              placeholder={t("naujaKelione.datosFormatas")}
              etikete={t("naujaKelione.pabaiga")}
              etiketesKlases="sr-only"
              value={laukai.pabaiga}
              onChange={keisti("pabaiga")}
              klaida={klaidos.pabaiga}
            />
          </div>
          <p className="mt-2 text-sm text-neutral-600">
            {t("naujaKelione.datosPagalba")}
          </p>
        </fieldset>
        <p className="flex items-start gap-3 rounded-lg border-2 border-dashed border-neutral-500 bg-neutral-100 px-4 py-3 text-sm">
          <Info aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
          {t("naujaKelione.kvietimoInfo")}
        </p>
        <div className="flex justify-end gap-3">
          <Link href="/keliones" className={mygtukoKlases("antrinis")}>
            {t("naujaKelione.atsaukti")}
          </Link>
          <PateiktiMygtukas>{t("naujaKelione.sukurti")}</PateiktiMygtukas>
        </div>
      </form>
    </section>
  );
}
