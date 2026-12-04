"use client";

import { useTransition } from "react";
import { useTrumpasPranesimas } from "@/components/ui/TrumpiPranesimai";
import type { BalsavimoRezultatas } from "@/lib/veiksmai/pasiulymai";

/**
 * Mygtuko veiksmas (balsas, ištrynimas, pasirinkimas): kol vyksta užklausa, `vykdoma = true`
 * ir mygtukai išjungti (N11.4); baigus – trumpas pranešimas apie rezultatą arba klaidą.
 */
export function useVeiksmas() {
  const [vykdoma, pradeti] = useTransition();
  const rodyti = useTrumpasPranesimas();

  function vykdyti(veiksmas: () => Promise<BalsavimoRezultatas>, poto?: () => void) {
    pradeti(async () => {
      const rezultatas = await veiksmas();
      poto?.();
      if (rezultatas.ok) rodyti(rezultatas.pranesimas);
      else rodyti(rezultatas.klaida, "klaida");
    });
  }

  return { vykdoma, vykdyti };
}
