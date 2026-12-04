import Link from "next/link";
import { ChevronLeft, Plus } from "lucide-react";
import { InicialuEile } from "@/components/ui/Inicialai";
import { mygtukoKlases } from "@/components/ui/Mygtukas";
import { Zenklelis } from "@/components/ui/Zenklelis";
import { PranesimuVarpelis, type PranesimoIrasas } from "@/components/isdestymas/PranesimuVarpelis";
import { datuIntervalas } from "@/lib/formatai";
import { t } from "@/lib/i18n";

export type KelionesAntrastesDuomenys = {
  id: string;
  pavadinimas: string;
  busena: "planuojama" | "uzbaigta";
  kryptis: string | null;
  pradziosData: string | null;
  pabaigosData: string | null;
  /** Kiek narių jau balsavo dėl datų (rodoma, kol datos renkamos). */
  datuBalsavimas: { balsavo: number; is: number } | null;
  /** Aktyvių narių vardai narystės tvarka (inicialams J O T E). */
  nariai: string[];
  /** „+ Pakviesti“ rodomas tik organizatoriui ir tik planuojamoje kelionėje. */
  galiPakviesti: boolean;
};

/** Eilutė „Kryptis: Roma · datos renkamos (balsavo 3 iš 4) · 4 nariai“. */
export function kelionesEilute(k: Pick<KelionesAntrastesDuomenys, "kryptis" | "pradziosData" | "pabaigosData" | "datuBalsavimas" | "nariai">): string {
  const kryptis = k.kryptis ? t("kelione.kryptis", { kryptis: k.kryptis }) : t("kelione.kryptisRenkama");
  const datos =
    k.pradziosData && k.pabaigosData
      ? datuIntervalas(k.pradziosData, k.pabaigosData)
      : k.datuBalsavimas
        ? t("kelione.datosRenkamosBalsavo", { balsavo: k.datuBalsavimas.balsavo, is: k.datuBalsavimas.is })
        : t("kelione.datosRenkamos");
  return [kryptis, datos, t("kelione.nariai", { n: k.nariai.length })].join(" · ");
}

/**
 * Kelionės antraštė (11–15 maketai). Telefone vietoj jos – siaura juosta su „Atgal“,
 * pavadinimu ir varpeliu (17 maketas).
 */
export function KelionesAntraste({ kelione, pranesimai = [] }: { kelione: KelionesAntrastesDuomenys; pranesimai?: PranesimoIrasas[] }) {
  return (
    <>
      {/* Telefonas */}
      <div className="flex items-center gap-2 border-b-2 border-neutral-900 bg-white px-2 py-2 md:hidden">
        <Link href="/keliones" aria-label={t("kelione.atgal")} className="inline-flex size-11 items-center justify-center rounded-md hover:bg-neutral-100">
          <ChevronLeft aria-hidden="true" className="size-6" />
        </Link>
        <h1 className="min-w-0 flex-1 truncate text-lg font-bold">{kelione.pavadinimas}</h1>
        <PranesimuVarpelis pranesimai={pranesimai} />
      </div>

      {/* Kompiuteris */}
      <div className="mx-auto hidden w-full max-w-7xl items-end gap-4 px-4 pt-4 md:flex">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-bold">{kelione.pavadinimas}</h1>
            <Zenklelis>{t(`kelione.busena.${kelione.busena}`)}</Zenklelis>
          </div>
          <p className="mt-1 text-sm text-neutral-600">{kelionesEilute(kelione)}</p>
        </div>
        <div className="flex items-center gap-4 pb-1">
          <InicialuEile vardai={kelione.nariai} />
          {kelione.galiPakviesti && (
            <Link href={`/keliones/${kelione.id}#pakviesti`} className={mygtukoKlases("antrinis")}>
              <Plus aria-hidden="true" className="size-4" />
              {t("kelione.pakviesti")}
            </Link>
          )}
        </div>
      </div>
    </>
  );
}
