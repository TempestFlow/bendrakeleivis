"use client";

import { useTransition } from "react";
import { useTrumpasPranesimas } from "@/components/ui/TrumpiPranesimai";
import type { MygtukoRezultatas } from "@/lib/veiksmai/rezultatas";

/**
 * Mygtuko veiksmas (balsas, ištrynimas, pasirinkimas): kol vyksta užklausa, `vykdoma = true`
 * ir mygtukai išjungti (N11.4); baigus – trumpas pranešimas apie rezultatą arba klaidą.
 */
export function useVeiksmas() {
  const [vykdoma, pradeti] = useTransition();
  const rodyti = useTrumpasPranesimas();

  function vykdyti(veiksmas: () => Promise<MygtukoRezultatas>, poto?: () => void) {
    pradeti(async () => {
      const rezultatas = await veiksmas();
      poto?.();
      if (rezultatas.ok) {
        if (rezultatas.pranesimas) rodyti(rezultatas.pranesimas);
        if (rezultatas.ispejimas) rodyti(rezultatas.ispejimas, "ispejimas");
      } else {
        rodyti(rezultatas.klaida, "klaida");
      }
    });
  }

  return { vykdoma, vykdyti };
}
