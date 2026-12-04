import type { Metadata } from "next";
import { VirsutineJuosta } from "@/components/isdestymas/VirsutineJuosta";
import { NaujoSlaptazodzioForma } from "@/components/paskyra/NaujoSlaptazodzioForma";
import { data } from "@/lib/formatai";
import { t } from "@/lib/i18n";
import { virsutinesJuostosDuomenys } from "@/lib/keliones";
import { organizuojamosKeliones, reikalautiPrisijungimo } from "@/lib/naudotojas";
import { keistiSlaptazodi } from "@/lib/veiksmai/paskyros";
import { PaskyrosTrynimas } from "./PaskyrosTrynimas";
import { VardoForma } from "./VardoForma";

export const metadata: Metadata = { title: t("paskyra.antraste") };

const korteles = "rounded-lg border-2 border-neutral-900 bg-white p-5 md:p-7";

// Paskyra (P2): vardas, slaptažodis, paskyros ištrynimas.
export default async function Paskyra() {
  const naudotojas = await reikalautiPrisijungimo();
  const [organizuojamos, juosta] = await Promise.all([organizuojamosKeliones(naudotojas.id), virsutinesJuostosDuomenys(naudotojas)]);

  return (
    <>
      <VirsutineJuosta {...juosta} />
      <main id="turinys" className="mx-auto w-full max-w-2xl space-y-6 px-4 py-8">
        <h1 className="text-3xl font-bold">{t("paskyra.antraste")}</h1>

        <section aria-labelledby="duomenu-antraste" className={korteles}>
          <h2 id="duomenu-antraste" className="mb-4 text-xl font-bold">
            {t("paskyra.duomenys")}
          </h2>
          <dl className="mb-5">
            <dt className="text-sm font-medium">{t("paskyra.elPastas")}</dt>
            <dd className="mt-1">{naudotojas.elPastas}</dd>
            <dd className="text-sm text-neutral-600">
              {t("paskyra.elPastasNekeiciamas")} {t("paskyra.registruota", { data: data(naudotojas.registracijosData) })}
            </dd>
          </dl>
          <VardoForma vardas={naudotojas.vardas} />
        </section>

        <section aria-labelledby="slaptazodzio-antraste" className={korteles}>
          <h2 id="slaptazodzio-antraste" className="mb-4 text-xl font-bold">
            {t("paskyra.slaptazodzioAntraste")}
          </h2>
          {!naudotojas.turiSlaptazodi && <p className="mb-4 text-neutral-700">{t("paskyra.googlePaskyra")}</p>}
          <NaujoSlaptazodzioForma
            veiksmas={keistiSlaptazodi}
            suDabartiniu={naudotojas.turiSlaptazodi}
            mygtukas={t("paskyra.keistiSlaptazodi")}
            idPriesdelis="paskyros-slaptazodis"
          />
        </section>

        <section aria-labelledby="trynimo-antraste" className={`${korteles} border-red-700`}>
          <h2 id="trynimo-antraste" className="mb-4 text-xl font-bold">
            {t("paskyra.trynimoAntraste")}
          </h2>
          <PaskyrosTrynimas organizuojamos={organizuojamos} />
        </section>
      </main>
    </>
  );
}
