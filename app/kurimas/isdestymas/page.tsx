import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { ApvalusVeiksmas } from "@/components/isdestymas/ApvalusVeiksmas";
import { KelionesAntraste } from "@/components/isdestymas/KelionesAntraste";
import { KelionesSkirtukai } from "@/components/isdestymas/KelionesSkirtukai";
import { VirsutineJuosta } from "@/components/isdestymas/VirsutineJuosta";
import { Mygtukas, PiktogramosMygtukas } from "@/components/ui/Mygtukas";
import { Pranesimas } from "@/components/ui/Pranesimas";
import { TekstoLaukas } from "@/components/ui/TekstoLaukas";
import { Zenklelis } from "@/components/ui/Zenklelis";
import { t } from "@/lib/i18n";
import { PerziurosValdikliai } from "./PerziurosValdikliai";

export const metadata: Metadata = { title: t("kurimas.antraste"), robots: { index: false } };

/**
 * Tik kūrimo režimui: bendri išdėstymo komponentai su maketų (11 maketas) duomenimis,
 * kad komanda matytų stilių, kol tikri langai dar nesukurti. Gamybinėje versijoje – 404.
 */
export default function IsdestymoPerziura() {
  if (process.env.NODE_ENV === "production") notFound();

  const pranesimai = [
    { id: "1", tekstas: t("kurimas.pranesimas1"), nuoroda: "/kurimas/isdestymas" },
    { id: "2", tekstas: t("kurimas.pranesimas2"), nuoroda: "/kurimas/isdestymas" },
    { id: "3", tekstas: t("kurimas.pranesimas3"), nuoroda: "/kurimas/isdestymas" },
  ];

  return (
    <>
      <VirsutineJuosta naudotojas={{ vardas: t("kurimas.naudotojoVardas"), administratorius: false }} pranesimai={pranesimai} slepetiTelefone />
      <KelionesAntraste
        pranesimai={pranesimai}
        kelione={{
          id: "pavyzdys",
          pavadinimas: t("kurimas.kelionesPavadinimas"),
          busena: "planuojama",
          kryptis: t("kurimas.kryptis"),
          pradziosData: null,
          pabaigosData: null,
          datuBalsavimas: { balsavo: 3, is: 4 },
          nariai: ["Jonas", "Ona", "Tomas", "Eglė"],
          galiPakviesti: true,
        }}
      />
      <KelionesSkirtukai kelionesId="pavyzdys" skaitikliai={{ pasiulymai: 2, islaidos: 1, pokalbis: 2 }} />

      <main id="turinys" className="mx-auto w-full max-w-7xl flex-1 px-4 pt-6 pb-28 md:pb-10">
        <h2 className="text-2xl font-bold">{t("kurimas.antraste")}</h2>
        <p className="mt-1 max-w-3xl text-neutral-700">{t("kurimas.paaiskinimas")}</p>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <section className="rounded-lg border-2 border-neutral-900 bg-white p-4">
            <h3 className="mb-3 font-bold">{t("kurimas.pranesimuPavyzdziai")}</h3>
            <div className="flex flex-col gap-3">
              <Pranesimas tipas="informacija" role="none">{t("kurimas.informacija")}</Pranesimas>
              <Pranesimas tipas="ispejimas" role="none">{t("kurimas.ispejimas")}</Pranesimas>
              <Pranesimas tipas="klaida" role="none">{t("kurimas.klaida")}</Pranesimas>
              <Pranesimas tipas="sekme" role="none">{t("kurimas.sekme")}</Pranesimas>
            </div>
          </section>

          <section className="rounded-lg border-2 border-neutral-900 bg-white p-4">
            <h3 className="mb-3 font-bold">{t("kurimas.mygtukai")}</h3>
            <div className="flex flex-wrap items-center gap-3">
              <Mygtukas variantas="pagrindinis" ikona={<Plus aria-hidden="true" className="size-4" />}>
                {t("kurimas.naujaIslaida")}
              </Mygtukas>
              <Mygtukas>{t("kurimas.antrinis")}</Mygtukas>
              <Mygtukas variantas="pavojingas">{t("kurimas.pavojingas")}</Mygtukas>
              <Mygtukas disabled>{t("kurimas.neaktyvus")}</Mygtukas>
              <PiktogramosMygtukas etikete={t("bendra.keisti")}>
                <Pencil aria-hidden="true" className="size-4" />
              </PiktogramosMygtukas>
              <PiktogramosMygtukas etikete={t("bendra.istrinti")}>
                <Trash2 aria-hidden="true" className="size-4" />
              </PiktogramosMygtukas>
            </div>
            <h3 className="mt-5 mb-3 font-bold">{t("kurimas.zenkleliai")}</h3>
            <div className="flex flex-wrap gap-2">
              <Zenklelis>{t("kelione.busena.planuojama")}</Zenklelis>
              <Zenklelis variantas="tamsus">{t("kurimas.isrinkta")}</Zenklelis>
              <Zenklelis variantas="akcentas">{t("kurimas.balsuojama")}</Zenklelis>
              <Zenklelis variantas="punktyrinis">{t("kurimas.istrinta")}</Zenklelis>
            </div>
          </section>

          <section className="rounded-lg border-2 border-neutral-900 bg-white p-4">
            <h3 className="mb-3 font-bold">{t("kurimas.laukas")}</h3>
            <TekstoLaukas id="pavyzdine-suma" etikete={t("kurimas.suma")} defaultValue="0" klaida={t("kurimas.klaida")} pagalba={t("kurimas.sumaPagalba")} inputMode="decimal" />
          </section>

          <section className="rounded-lg border-2 border-neutral-900 bg-white p-4">
            <PerziurosValdikliai />
          </section>
        </div>
      </main>
      <ApvalusVeiksmas href="/kurimas/isdestymas" etikete={t("kurimas.naujaIslaida")} />
    </>
  );
}
