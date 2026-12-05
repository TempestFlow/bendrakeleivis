"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTrumpasPranesimas } from "@/components/ui/TrumpiPranesimai";
import { t, zodynas } from "@/lib/i18n";

// Trumpas pranešimas po nukreipimo: serverio veiksmas nukreipia į „…?pranesimas=raktas“,
// o šis komponentas parodo tekstą ir pašalina parametrą iš adreso.
// Rodomi tik žinomi raktai iš kalbos failo skyriaus „pranesimai“.
const KLAIDOS = new Set(["kvietimasNebegalioja", "pasalintasIsKeliones"]);
const INFORMACIJA = new Set(["administratoriusNeprisijungia"]);

export function PranesimasIsAdreso() {
  const parametrai = useSearchParams();
  const kelias = usePathname();
  const router = useRouter();
  const rodyti = useTrumpasPranesimas();
  const raktas = parametrai.get("pranesimas");

  useEffect(() => {
    if (!raktas) return;
    if (Object.hasOwn(zodynas.pranesimai, raktas)) {
      const r = raktas as keyof typeof zodynas.pranesimai;
      rodyti(t(`pranesimai.${r}`), KLAIDOS.has(r) ? "klaida" : INFORMACIJA.has(r) ? "informacija" : "sekme");
    }
    const kiti = new URLSearchParams(parametrai);
    kiti.delete("pranesimas");
    router.replace(kiti.size ? `${kelias}?${kiti}` : kelias, { scroll: false });
  }, [raktas, parametrai, kelias, router, rodyti]);

  return null;
}
