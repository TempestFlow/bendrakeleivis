"use client";

import Link from "next/link";
import { useId } from "react";
import { ChevronDown, LogOut, UserRound } from "lucide-react";
import { Inicialai } from "@/components/ui/Inicialai";
import { useIsskleidziamas } from "@/components/isdestymas/useIsskleidziamas";
import { atsijungti } from "@/lib/veiksmai/sesija";
import { t } from "@/lib/i18n";

/** Naudotojo meniu viršutinėje juostoje: „Paskyra“ ir „Atsijungti“. */
export function NaudotojoMeniu({ vardas }: { vardas: string }) {
  const { atidarytas, setAtidarytas, blokas } = useIsskleidziamas<HTMLDivElement>();
  const meniuId = useId();

  return (
    <div ref={blokas} className="relative">
      <button
        type="button"
        aria-expanded={atidarytas}
        aria-controls={meniuId}
        onClick={() => setAtidarytas(!atidarytas)}
        className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-neutral-900 bg-white py-1 pr-3 pl-1 hover:bg-neutral-100"
      >
        <Inicialai vardas={vardas} />
        <span className="sr-only">{t("virsutineJuosta.naudotojoMeniu")}: </span>
        <span className="hidden max-w-40 truncate sm:inline">{vardas}</span>
        <ChevronDown aria-hidden="true" className="size-4" />
      </button>

      <div
        id={meniuId}
        hidden={!atidarytas}
        className="absolute right-0 z-50 mt-2 w-48 rounded-lg border-2 border-neutral-900 bg-white p-1 shadow-lg"
      >
        <Link
          href="/paskyra"
          onClick={() => setAtidarytas(false)}
          className="flex min-h-11 items-center gap-2 rounded px-3 text-sm hover:bg-neutral-100"
        >
          <UserRound aria-hidden="true" className="size-4" />
          {t("virsutineJuosta.paskyra")}
        </Link>
        <form action={atsijungti}>
          <button type="submit" className="flex min-h-11 w-full items-center gap-2 rounded px-3 text-left text-sm hover:bg-neutral-100">
            <LogOut aria-hidden="true" className="size-4" />
            {t("virsutineJuosta.atsijungti")}
          </button>
        </form>
      </div>
    </div>
  );
}
