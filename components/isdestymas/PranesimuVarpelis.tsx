"use client";

import Link from "next/link";
import { useId } from "react";
import { Bell } from "lucide-react";
import { Skaitiklis } from "@/components/ui/Skaitiklis";
import { useIsskleidziamas } from "@/components/isdestymas/useIsskleidziamas";
import { t } from "@/lib/i18n";

export type PranesimoIrasas = { id: string; tekstas: string; nuoroda: string };

/**
 * Varpelis viršuje (P3). Pranešimai skaičiuojami iš esamų duomenų (laukiantys balsavimai,
 * laukiantys patvirtinimai) – atskiros pranešimų lentelės duomenų bazėje nėra.
 */
export function PranesimuVarpelis({ pranesimai }: { pranesimai: PranesimoIrasas[] }) {
  const { atidarytas, setAtidarytas, blokas } = useIsskleidziamas<HTMLDivElement>();
  const sarasoId = useId();
  const kiekis = pranesimai.length;

  return (
    <div ref={blokas} className="relative">
      <button
        type="button"
        aria-expanded={atidarytas}
        aria-controls={sarasoId}
        aria-label={kiekis > 0 ? t("virsutineJuosta.pranesimuSkaicius", { n: kiekis }) : t("virsutineJuosta.pranesimai")}
        onClick={() => setAtidarytas(!atidarytas)}
        className="relative inline-flex size-11 items-center justify-center rounded-full border-2 border-neutral-900 bg-white hover:bg-neutral-100"
      >
        <Bell aria-hidden="true" className="size-5" />
        <Skaitiklis kiekis={kiekis} className="absolute -top-1.5 -right-1.5" />
      </button>

      <div
        id={sarasoId}
        hidden={!atidarytas}
        className="absolute right-0 z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-lg border-2 border-neutral-900 bg-white p-2 shadow-lg"
      >
        <p className="px-2 py-1 text-sm font-bold">{t("virsutineJuosta.pranesimai")}</p>
        {kiekis === 0 ? (
          <p className="px-2 py-2 text-sm text-neutral-600">{t("virsutineJuosta.naujuPranesimuNera")}</p>
        ) : (
          <ul>
            {pranesimai.map((p) => (
              <li key={p.id}>
                <Link
                  href={p.nuoroda}
                  onClick={() => setAtidarytas(false)}
                  className="block min-h-11 rounded px-2 py-2 text-sm hover:bg-neutral-100"
                >
                  {p.tekstas}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
