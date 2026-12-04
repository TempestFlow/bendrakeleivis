import type { Metadata } from "next";
import { t } from "@/lib/i18n";
import { kvietimoInformacija } from "@/lib/kvietimai";
import { PrisijungimoLangas } from "./PrisijungimoLangas";

export const metadata: Metadata = { title: t("prisijungimas.puslapis") };

type Savybes = { searchParams: Promise<{ kvietimas?: string; grizti?: string; klaida?: string }> };

// /prisijungti – prisijungimas ir registracija viename lange.
// Prisijungusį naudotoją proxy.ts iš čia nukreipia į „Mano kelionės“.
export default async function Prisijungimas({ searchParams }: Savybes) {
  const { kvietimas, grizti, klaida } = await searchParams;
  const informacija = kvietimas ? await kvietimoInformacija(kvietimas) : null;

  return (
    <PrisijungimoLangas
      kvietimas={informacija?.galioja ? informacija : undefined}
      grizti={grizti}
      uzblokuota={klaida === "uzblokuota"}
    />
  );
}
