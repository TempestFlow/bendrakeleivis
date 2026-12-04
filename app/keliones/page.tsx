import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { VirsutineJuosta } from "@/components/isdestymas/VirsutineJuosta";
import { t } from "@/lib/i18n";
import { juostosNaudotojas, reikalautiPrisijungimo } from "@/lib/naudotojas";

export const metadata: Metadata = { title: t("keliones.antraste") };

// „Mano kelionės“ (10 maketas). Kol kas – tik antraštė; kelionių sąrašas – 4 etape.
export default async function ManoKeliones() {
  const naudotojas = await reikalautiPrisijungimo();
  if (naudotojas.sistemosRole === "administratorius") redirect("/admin/paskyros");

  return (
    <>
      <VirsutineJuosta naudotojas={juostosNaudotojas(naudotojas)} />
      <main id="turinys" className="mx-auto w-full max-w-5xl px-4 py-8">
        <h1 className="text-3xl font-bold">{t("keliones.antraste")}</h1>
        <p className="mt-4 text-neutral-600">{t("keliones.netrukus")}</p>
      </main>
    </>
  );
}
