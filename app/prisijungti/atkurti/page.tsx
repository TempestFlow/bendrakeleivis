import type { Metadata } from "next";
import Link from "next/link";
import { VirsutineJuosta } from "@/components/isdestymas/VirsutineJuosta";
import { Pranesimas } from "@/components/ui/Pranesimas";
import { t } from "@/lib/i18n";
import { AtkurimoForma } from "./AtkurimoForma";

export const metadata: Metadata = { title: t("atkurimas.antraste") };

type Savybes = { searchParams: Promise<{ klaida?: string }> };

// „Pamiršote slaptažodį?“ (P1): įvedamas el. paštas, Supabase Auth išsiunčia nuorodą (galioja 1 val.).
export default async function Atkurimas({ searchParams }: Savybes) {
  const { klaida } = await searchParams;
  return (
    <>
      <VirsutineJuosta />
      <main id="turinys" className="mx-auto w-full max-w-md px-4 py-8">
        <section className="rounded-lg border-2 border-neutral-900 bg-white p-5 md:p-7">
          <h1 className="text-2xl font-bold">{t("atkurimas.antraste")}</h1>
          <p className="mt-2 mb-5 text-neutral-700">{t("atkurimas.paaiskinimas")}</p>
          {klaida === "nuoroda" && (
            <Pranesimas tipas="klaida" className="mb-4">
              {t("atkurimas.nuorodaNegalioja")}
            </Pranesimas>
          )}
          <AtkurimoForma />
        </section>
        <p className="mt-4">
          <Link href="/prisijungti" className="underline underline-offset-2">
            {t("atkurimas.atgal")}
          </Link>
        </p>
      </main>
    </>
  );
}
