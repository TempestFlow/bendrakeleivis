import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { VirsutineJuosta } from "@/components/isdestymas/VirsutineJuosta";
import { mygtukoKlases } from "@/components/ui/Mygtukas";
import { t } from "@/lib/i18n";
import { kvietimoInformacija } from "@/lib/kvietimai";
import { gautiPrisijungusi, juostosNaudotojas } from "@/lib/naudotojas";
import { sukurtiSupabase } from "@/lib/supabase/server";
import { PrisijungimoLangas } from "@/app/prisijungti/PrisijungimoLangas";

export const metadata: Metadata = { title: t("prisijungimas.puslapis") };

type Savybes = { params: Promise<{ kodas: string }> };

// Kvietimo nuoroda /k/<kodas> (verslo taisyklė 7):
// – kvietimas negalioja → „Kvietimas nebegalioja“;
// – svečias → prisijungimo ir registracijos langas su kvietimo juosta;
// – prisijungęs naudotojas → iškart tampa dalyviu ir atidaroma kelionė.
export default async function Kvietimas({ params }: Savybes) {
  const { kodas } = await params;
  const informacija = await kvietimoInformacija(kodas);
  const naudotojas = await gautiPrisijungusi();

  if (!informacija?.galioja) {
    return (
      <>
        <VirsutineJuosta naudotojas={naudotojas ? juostosNaudotojas(naudotojas) : undefined} />
        <main id="turinys" className="mx-auto w-full max-w-xl px-4 py-12 text-center">
          <h1 className="text-2xl font-bold">{t("kvietimas.nebegaliojaAntraste")}</h1>
          <p className="mt-3">{t("kvietimas.nebegaliojaTekstas")}</p>
          <Link href={naudotojas ? "/keliones" : "/prisijungti"} className={mygtukoKlases("pagrindinis", "mt-6")}>
            {naudotojas ? t("klaidos.griztiIKeliones") : t("prisijungimas.mygtukas")}
          </Link>
        </main>
      </>
    );
  }

  if (naudotojas) {
    if (naudotojas.busena !== "aktyvi") redirect("/auth/atsijungti?klaida=uzblokuota");
    const supabase = await sukurtiSupabase();
    const { data: kelioneId, error } = await supabase.rpc("prisijungti_pagal_kvietima", { p_kodas: kodas });
    redirect(error ? "/keliones?pranesimas=kvietimasNebegalioja" : `/keliones/${kelioneId}`);
  }

  return <PrisijungimoLangas kvietimas={informacija} />;
}
