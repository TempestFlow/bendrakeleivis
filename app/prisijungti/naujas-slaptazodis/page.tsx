import type { Metadata } from "next";
import Link from "next/link";
import { VirsutineJuosta } from "@/components/isdestymas/VirsutineJuosta";
import { NaujoSlaptazodzioForma } from "@/components/paskyra/NaujoSlaptazodzioForma";
import { mygtukoKlases } from "@/components/ui/Mygtukas";
import { Pranesimas } from "@/components/ui/Pranesimas";
import { t } from "@/lib/i18n";
import { gautiPrisijungusi } from "@/lib/naudotojas";
import { nustatytiNaujaSlaptazodi } from "@/lib/veiksmai/paskyros";

export const metadata: Metadata = { title: t("atkurimas.naujoAntraste") };

// Čia patenkama iš atkūrimo laiško nuorodos (per /auth/patvirtinti, kuris sukuria sesiją).
export default async function NaujasSlaptazodis() {
  const naudotojas = await gautiPrisijungusi();
  return (
    <>
      <VirsutineJuosta />
      <main id="turinys" className="mx-auto w-full max-w-md px-4 py-8">
        <section className="rounded-lg border-2 border-neutral-900 bg-white p-5 md:p-7">
          <h1 className="text-2xl font-bold">{t("atkurimas.naujoAntraste")}</h1>
          {naudotojas ? (
            <>
              <p className="mt-2 mb-5 text-neutral-700">{t("atkurimas.naujoPaaiskinimas")}</p>
              <NaujoSlaptazodzioForma
                veiksmas={nustatytiNaujaSlaptazodi}
                mygtukas={t("atkurimas.issaugoti")}
                idPriesdelis="atkurimo"
              />
            </>
          ) : (
            <>
              <Pranesimas tipas="klaida" className="mt-4">
                {t("atkurimas.nuorodaNegalioja")}
              </Pranesimas>
              <Link href="/prisijungti/atkurti" className={mygtukoKlases("pagrindinis", "mt-5")}>
                {t("atkurimas.mygtukas")}
              </Link>
            </>
          )}
        </section>
      </main>
    </>
  );
}
