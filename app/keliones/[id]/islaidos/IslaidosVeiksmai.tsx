"use client";

import { useState } from "react";
import Link from "next/link";
import { Pencil, Trash2 } from "lucide-react";
import { mygtukoKlases, PiktogramosMygtukas } from "@/components/ui/Mygtukas";
import { PatvirtinimoLangas } from "@/components/ui/PatvirtinimoLangas";
import { useVeiksmas } from "@/components/ui/useVeiksmas";
import { t } from "@/lib/i18n";
import { istrintiIslaida } from "@/lib/veiksmai/islaidos";

type Savybes = { kelionesId: string; islaidosId: string; aprasymas: string; suma: string; keistiHref: string };

/** Pieštukas ir šiukšliadėžė prie savo įvestos išlaidos (R6.2, N3.3). Ištrynimas – su patvirtinimu. */
export function IslaidosVeiksmai({ kelionesId, islaidosId, aprasymas, suma, keistiHref }: Savybes) {
  const [klausiama, setKlausiama] = useState(false);
  const { vykdoma, vykdyti } = useVeiksmas();

  return (
    <div className="flex w-full shrink-0 justify-end gap-2 sm:w-auto">
      <Link href={keistiHref} aria-label={t("islaidos.keistiEtikete", { aprasymas })} title={t("islaidos.keistiEtikete", { aprasymas })} className={mygtukoKlases("antrinis", "px-0")}>
        <Pencil aria-hidden="true" className="size-4" />
      </Link>
      <PiktogramosMygtukas etikete={t("islaidos.salintiEtikete", { aprasymas })} onClick={() => setKlausiama(true)} disabled={vykdoma}>
        <Trash2 aria-hidden="true" className="size-4" />
      </PiktogramosMygtukas>
      <PatvirtinimoLangas
        atidarytas={klausiama}
        antraste={t("islaidos.salintiAntraste")}
        tekstas={t("islaidos.salintiTekstas", { aprasymas, suma })}
        patvirtintiTekstas={t("islaidos.salinti")}
        pavojingas
        vykdoma={vykdoma}
        onPatvirtinti={() => vykdyti(() => istrintiIslaida(kelionesId, islaidosId), () => setKlausiama(false))}
        onAtsaukti={() => setKlausiama(false)}
      />
    </div>
  );
}
