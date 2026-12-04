import Link from "next/link";
import { MapPinned } from "lucide-react";
import { InicialuEile } from "@/components/ui/Inicialai";
import { mygtukoKlases } from "@/components/ui/Mygtukas";
import { Zenklelis } from "@/components/ui/Zenklelis";
import { aktyvusNariai, skirtukuSkaitikliai } from "@/lib/demesys";
import { datuIntervalas, suma } from "@/lib/formatai";
import { t } from "@/lib/i18n";
import type { KelionesSuvestine } from "@/lib/keliones";
import { NaujuZinuciuEilute } from "./NaujuZinuciuEilute";

/** „Roma · datos renkamos“, „Kryptis ir datos renkamos“, „Ryga · 2026-08-01 – 2026-08-03“. */
export function kryptisIrDatos(k: KelionesSuvestine["kelione"]): string {
  if (!k.kryptis && !k.pradziosData) return t("keliones.kryptisIrDatosRenkamos");
  const kryptis = k.kryptis ?? t("keliones.kryptisRenkama");
  const datos = k.pradziosData && k.pabaigosData ? datuIntervalas(k.pradziosData, k.pabaigosData) : t("keliones.datosRenkamos");
  return `${kryptis} · ${datos}`;
}

/** Planuojamos kelionės kortelė (10 maketas). */
export function KelionesKortele({ suvestine, naudotojasId }: { suvestine: KelionesSuvestine; naudotojasId: string }) {
  const { kelione, manoRole } = suvestine;
  const nariai = aktyvusNariai(suvestine.nariai);
  const balsu = skirtukuSkaitikliai(suvestine.demesys).pasiulymai;
  const balansas = suvestine.balansai.get(naudotojasId) ?? 0;
  const antrastesId = `kelione-${kelione.id}`;

  return (
    <article aria-labelledby={antrastesId} className="flex flex-col overflow-hidden rounded-lg border-2 border-neutral-900 bg-white">
      {/* Vieta paveikslėliui (maketuose – rėmelis su kryželiu) */}
      <div className="relative flex h-24 items-center justify-center border-b-2 border-neutral-900 bg-akcentas-sviesus">
        <MapPinned aria-hidden="true" className="size-10 text-akcentas" />
        <span className="absolute top-3 left-3">
          <Zenklelis>{t(`kelione.busena.${kelione.busena}`)}</Zenklelis>
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 id={antrastesId} className="text-xl font-bold">
          {kelione.pavadinimas}
        </h3>
        <p className="text-neutral-600">{kryptisIrDatos(kelione)}</p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <InicialuEile vardai={nariai.map((n) => n.vardas)} />
          <p className="text-sm text-neutral-600">
            {t("kelione.nariai", { n: nariai.length })} ·{" "}
            {manoRole === "organizatorius" ? t("keliones.jusOrganizatorius") : t("keliones.jusDalyvis")}
          </p>
        </div>
        <ul className="mt-4 list-inside list-disc space-y-1 border-t border-neutral-300 pt-3">
          {balsu > 0 && <li>{t("keliones.laukiaBalso", { n: balsu })}</li>}
          <li>
            {balansas > 0.004
              ? t("keliones.jumsTuriGrazinti", { suma: suma(balansas) })
              : balansas < -0.004
                ? t("keliones.jusTuriteGrazinti", { suma: suma(-balansas) })
                : t("keliones.skoluNera")}
          </li>
          <NaujuZinuciuEilute kelionesId={kelione.id} zinutes={suvestine.zinutes} />
        </ul>
        <div className="mt-auto flex justify-end pt-4">
          <Link
            href={`/keliones/${kelione.id}`}
            aria-label={t("keliones.atidarytiKelione", { pavadinimas: kelione.pavadinimas })}
            className={mygtukoKlases("antrinis")}
          >
            {t("keliones.atidaryti")}
          </Link>
        </div>
      </div>
    </article>
  );
}

/** Užbaigtos kelionės eilutė (10 maketas, apačioje). */
export function UzbaigtosKelionesEilute({ suvestine }: { suvestine: KelionesSuvestine }) {
  const { kelione } = suvestine;
  return (
    <article className="flex flex-wrap items-center gap-4 rounded-lg border-2 border-neutral-900 bg-white p-4">
      <div aria-hidden="true" className="hidden size-16 shrink-0 items-center justify-center rounded border-2 border-neutral-900 bg-neutral-100 sm:flex">
        <MapPinned className="size-7 text-neutral-600" />
      </div>
      <div className="min-w-48 flex-1">
        <h3 className="text-lg font-bold">{kelione.pavadinimas}</h3>
        <p className="text-neutral-600">
          {kryptisIrDatos(kelione)} · {t("keliones.tikPerziura")}
        </p>
      </div>
      <Zenklelis>{t(`kelione.busena.${kelione.busena}`)}</Zenklelis>
      <Link
        href={`/keliones/${kelione.id}`}
        aria-label={t("keliones.perziuretiKelione", { pavadinimas: kelione.pavadinimas })}
        className={mygtukoKlases("antrinis")}
      >
        {t("keliones.perziureti")}
      </Link>
    </article>
  );
}
