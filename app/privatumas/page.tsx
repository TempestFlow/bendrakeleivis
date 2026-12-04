import type { Metadata } from "next";
import { VirsutineJuosta } from "@/components/isdestymas/VirsutineJuosta";
import { t, zodynas } from "@/lib/i18n";

export const metadata: Metadata = { title: t("privatumas.antraste") };

// Privatumo politika (N13.1–N13.3). Viešas puslapis – pasiekiamas ir neprisijungus (nuoroda iš registracijos formos).
export default function Privatumas() {
  const { skyriai } = zodynas.privatumas;
  return (
    <>
      <VirsutineJuosta />
      <main id="turinys" className="mx-auto w-full max-w-3xl px-4 py-8">
        <h1 className="text-3xl font-bold">{t("privatumas.antraste")}</h1>
        <p className="mt-1 text-sm text-neutral-600">{t("privatumas.atnaujinta")}</p>
        <p className="mt-6">{t("privatumas.ivadas")}</p>
        {skyriai.map((skyrius) => (
          <section key={skyrius.antraste} className="mt-6">
            <h2 className="text-xl font-bold">{skyrius.antraste}</h2>
            {skyrius.tekstas.map((pastraipa) => (
              <p key={pastraipa} className="mt-2">
                {pastraipa}
              </p>
            ))}
          </section>
        ))}
      </main>
    </>
  );
}
