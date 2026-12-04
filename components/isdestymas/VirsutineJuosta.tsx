import Link from "next/link";
import { NaudotojoMeniu } from "@/components/isdestymas/NaudotojoMeniu";
import { PranesimuVarpelis, type PranesimoIrasas } from "@/components/isdestymas/PranesimuVarpelis";
import { t } from "@/lib/i18n";

type Savybes = {
  /** Neprisijungusiam svečiui rodomas tik pavadinimas (kaip 09 makete). */
  naudotojas?: { vardas: string; administratorius: boolean };
  pranesimai?: PranesimoIrasas[];
  /** Kelionės languose telefone juostą pakeičia kelionės antraštė su mygtuku „Atgal“ (17 maketas). */
  slepetiTelefone?: boolean;
};

/** Viršutinė juosta: „Bendrakeleivis“, „Mano kelionės“, varpelis, naudotojo meniu. */
export function VirsutineJuosta({ naudotojas, pranesimai = [], slepetiTelefone = false }: Savybes) {
  const administratorius = naudotojas?.administratorius ?? false;
  const pradzia = !naudotojas ? "/prisijungti" : administratorius ? "/admin/paskyros" : "/keliones";

  return (
    <header className={`border-b-2 border-neutral-900 bg-white ${slepetiTelefone ? "hidden md:block" : ""}`}>
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 md:gap-8">
        <Link href={pradzia} className="rounded border-2 border-neutral-900 px-3 py-1.5 text-lg font-bold tracking-wide">
          {t("programa.pavadinimas")}
        </Link>

        {naudotojas &&
          (administratorius ? (
            <p className="hidden sm:block">
              <span className="font-bold">{t("virsutineJuosta.administravimas")}</span> · {t("virsutineJuosta.paskyros")}
            </p>
          ) : (
            <nav aria-label={t("virsutineJuosta.pagrindinisMeniu")} className="hidden sm:block">
              <Link href="/keliones" className="rounded px-1 py-2 hover:underline">
                {t("virsutineJuosta.manoKeliones")}
              </Link>
            </nav>
          ))}

        <div className="flex-1" />

        {naudotojas && !administratorius && <PranesimuVarpelis pranesimai={pranesimai} />}
        {naudotojas && <NaudotojoMeniu vardas={naudotojas.vardas} />}
      </div>
    </header>
  );
}
