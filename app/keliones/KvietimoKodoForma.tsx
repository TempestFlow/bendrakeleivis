"use client";

import { useActionState, useState } from "react";
import { CircleAlert } from "lucide-react";
import { PateiktiMygtukas } from "@/components/ui/PateiktiMygtukas";
import { t } from "@/lib/i18n";
import { prisijungtiKodu } from "@/lib/veiksmai/keliones";
import type { FormosBusena } from "@/lib/veiksmai/paskyros";

/** „Kvietimo kodas“ + „Prisijungti“ (10 maketas): prisijungimas prie kelionės įvedus kodą ar nuorodą. */
export function KvietimoKodoForma() {
  const [busena, veiksmas] = useActionState<FormosBusena, FormData>(prisijungtiKodu, {});
  const [kodas, setKodas] = useState("");
  const klaida = busena.klaidos?.kodas;

  return (
    <form action={veiksmas} noValidate className="w-full sm:w-auto">
      <div className="flex gap-2">
        <label htmlFor="kvietimo-kodas" className="sr-only">
          {t("keliones.kvietimoKodas")}
        </label>
        <input
          id="kvietimo-kodas"
          name="kodas"
          autoComplete="off"
          spellCheck={false}
          maxLength={300}
          placeholder={t("keliones.kvietimoKodas")}
          title={t("keliones.kvietimoKodasPagalba")}
          value={kodas}
          onChange={(e) => setKodas(e.target.value)}
          aria-invalid={klaida ? true : undefined}
          aria-describedby={klaida ? "kvietimo-kodas-klaida" : undefined}
          className="min-h-11 w-full min-w-0 rounded-md border border-neutral-500 bg-white px-3 placeholder:text-neutral-500 aria-invalid:border-2 aria-invalid:border-red-700 sm:w-56 md:min-h-10"
        />
        <PateiktiMygtukas variantas="antrinis">{t("keliones.prisijungti")}</PateiktiMygtukas>
      </div>
      {klaida && (
        <p id="kvietimo-kodas-klaida" className="mt-1 flex max-w-sm items-start gap-1 text-sm text-red-800">
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {klaida}
        </p>
      )}
    </form>
  );
}
